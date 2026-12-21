"""Student attempts. Timestamps are UTC, labels are original option identifiers."""
from random import shuffle
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from app.api.deps import current_user
from app.core.db import transaction

router = APIRouter(tags=["Attempts"])


def student(user=Depends(current_user)):
    if user["is_superuser"]:
        raise HTTPException(403, "Chỉ dành cho sinh viên.")
    return user["id"]


class Answers(BaseModel):
    # Keys are original question numbers. Null explicitly clears a selection.
    answers: dict[int, Literal["A", "B", "C", "D"] | None] = Field(max_length=100)


def grade(c, attempt_id, status):
    """Caller holds the update lock on an active attempt."""
    c.execute("""UPDATE aq SET is_correct=o.is_correct
                 FROM dbo.attempt_question aq
                 LEFT JOIN dbo.answer_option o ON o.question_id=aq.question_id
                 AND o.option_label=aq.selected_option_label WHERE aq.attempt_id=%s""",
              (attempt_id,))
    c.execute("""UPDATE a SET status=%s, submitted_at=CASE WHEN deadline_at<SYSUTCDATETIME()
                 THEN deadline_at ELSE SYSUTCDATETIME() END,
                 correct_count=t.rights, wrong_count=t.wrongs, skipped_count=t.skips
                 FROM dbo.attempt a JOIN (
                    SELECT attempt_id, COUNT(CASE WHEN is_correct=1 THEN 1 END) rights,
                    COUNT(CASE WHEN is_correct=0 THEN 1 END) wrongs,
                    COUNT(*)-COUNT(selected_option_label) skips
                    FROM dbo.attempt_question WHERE attempt_id=%s GROUP BY attempt_id
                 ) t ON t.attempt_id=a.id WHERE a.status='IN_PROGRESS'""",
              (status, attempt_id))


def locked(c, attempt_id, uid):
    c.execute("""SELECT id,exam_id,status,started_at,deadline_at,submitted_at,total_questions,
                 correct_count,wrong_count,skipped_count,
                 DATEDIFF(second,SYSUTCDATETIME(),deadline_at) remaining_seconds
                 FROM dbo.attempt WITH (UPDLOCK) WHERE id=%s AND student_id=%s""",
              (attempt_id, uid))
    row = c.fetchone()
    if not row:
        raise HTTPException(404, "Không tìm thấy lượt thi.")
    if row["status"] == "IN_PROGRESS" and row["remaining_seconds"] <= 0:
        grade(c, attempt_id, "AUTO_SUBMITTED")
        return locked(c, attempt_id, uid)
    if row["status"] != "IN_PROGRESS":
        row["remaining_seconds"] = 0
    return row


def expire_due():
    with transaction() as c:
        c.execute("""SELECT TOP (100) id FROM dbo.attempt WITH (UPDLOCK, READPAST)
                     WHERE status='IN_PROGRESS' AND deadline_at<=SYSUTCDATETIME()
                     ORDER BY deadline_at""")
        for row in c.fetchall():
            grade(c, row["id"], "AUTO_SUBMITTED")


def create_attempt(c, exam, uid):
    c.execute("""SELECT q.id,q.part_no,p.shuffle_questions,
                 COALESCE(q.shuffle_options_override,p.shuffle_options) mix
                 FROM dbo.question q JOIN dbo.exam_part p
                 ON p.exam_id=q.exam_id AND p.part_no=q.part_no
                 WHERE q.exam_id=%s ORDER BY q.question_no""", (exam["id"],))
    questions = c.fetchall()
    if len(questions) != exam["total_questions"]:
        raise HTTPException(409, "Đề thi thiếu câu hỏi.")
    independent = [q for q in questions if q["part_no"] == 5]
    if independent and independent[0]["shuffle_questions"]:
        shuffle(independent)
        questions[:len(independent)] = independent
    c.execute("""INSERT INTO dbo.attempt(exam_id,student_id,deadline_at,total_questions)
                 OUTPUT inserted.id VALUES(%s,%s,DATEADD(minute,%s,SYSUTCDATETIME()),%s)""",
              (exam["id"], uid, exam["duration_minutes"], len(questions)))
    aid = c.fetchone()["id"]
    rows = []
    for pos, q in enumerate(questions, 1):
        labels = list("ABCD")
        if q["mix"]:
            shuffle(labels)
        rows.append((exam["id"], aid, q["id"], pos, "".join(labels)))
    c.executemany("""INSERT INTO dbo.attempt_question
                     (exam_id,attempt_id,question_id,display_order,option_order)
                     VALUES(%s,%s,%s,%s,%s)""", rows)
    return locked(c, aid, uid)


def content(c, row):
    if row["status"] != "IN_PROGRESS":
        return row
    c.execute("""SELECT aq.display_order,aq.option_order,aq.selected_option_label,
                 q.question_no,q.part_no,q.question_text,q.passage_id,o.option_label,o.option_text
                 FROM dbo.attempt_question aq JOIN dbo.question q ON q.id=aq.question_id
                 JOIN dbo.answer_option o ON o.question_id=q.id
                 WHERE aq.attempt_id=%s ORDER BY aq.display_order,
                 CHARINDEX(o.option_label,aq.option_order)""", (row["id"],))
    questions = {}
    for item in c.fetchall():
        label, text = item.pop("option_label"), item.pop("option_text")
        question = questions.setdefault(item["question_no"], dict(item, options=[]))
        question["options"].append({"label": label, "text": text})
    c.execute("""SELECT pc.id,pc.passage_id,pc.position,pc.content_type,pc.text_content
                 FROM dbo.passage_content pc JOIN dbo.passage p ON p.id=pc.passage_id
                 WHERE p.exam_id=%s ORDER BY pc.passage_id,pc.position""", (row["exam_id"],))
    return dict(row, questions=list(questions.values()), contents=c.fetchall())


@router.post("/exams/{exam_id}/attempts")
def start(exam_id: int, uid=Depends(student)):
    """Start or resume. Reopening an active attempt never resets its deadline."""
    with transaction() as c:
        c.execute("""SELECT id,duration_minutes,total_questions FROM dbo.exam WITH (UPDLOCK)
                     WHERE id=%s AND status='PUBLISHED'""", (exam_id,))
        exam = c.fetchone()
        if not exam:
            raise HTTPException(404, "Đề chưa được xuất bản.")
        c.execute("""SELECT id FROM dbo.attempt WITH (UPDLOCK)
                     WHERE exam_id=%s AND student_id=%s AND status='IN_PROGRESS'""",
                  (exam_id, uid))
        active = c.fetchone()
        row = locked(c, active["id"], uid) if active else None
        if not row or row["status"] != "IN_PROGRESS":
            row = create_attempt(c, exam, uid)
        return content(c, row)


@router.get("/attempts/{attempt_id}")
def resume(attempt_id: int, uid=Depends(student)):
    with transaction() as c:
        return content(c, locked(c, attempt_id, uid))


@router.get("/attempts/{attempt_id}/images/{content_id}")
def image(attempt_id: int, content_id: int, uid=Depends(student)):
    with transaction() as c:
        row = locked(c, attempt_id, uid)
        c.execute("""SELECT pc.image_data,pc.image_mime FROM dbo.passage_content pc
                     JOIN dbo.passage p ON p.id=pc.passage_id
                     WHERE p.exam_id=%s AND pc.id=%s AND pc.content_type='IMAGE'""",
                  (row["exam_id"], content_id))
        data = c.fetchone()
    if not data:
        raise HTTPException(404, "Không tìm thấy ảnh.")
    return Response(bytes(data["image_data"]), media_type=data["image_mime"])


def record(c, row, body):
    if not body or not body.answers:
        return
    c.execute("""SELECT q.question_no,q.id FROM dbo.attempt_question aq
                 JOIN dbo.question q ON q.id=aq.question_id WHERE aq.attempt_id=%s""",
              (row["id"],))
    ids = {q["question_no"]: q["id"] for q in c.fetchall()}
    if body.answers.keys() - ids.keys():
        raise HTTPException(422, "Câu hỏi không thuộc lượt thi.")
    c.executemany("""UPDATE dbo.attempt_question SET selected_option_label=%s,
                     updated_at=SYSUTCDATETIME() WHERE attempt_id=%s AND question_id=%s""",
                  [(value, row["id"], ids[key]) for key, value in body.answers.items()])


@router.patch("/attempts/{attempt_id}/answers")
def save(attempt_id: int, body: Answers, uid=Depends(student)):
    with transaction() as c:
        row = locked(c, attempt_id, uid)
        if row["status"] == "IN_PROGRESS":
            record(c, row, body)
            return row
    raise HTTPException(409, "Bài thi đã kết thúc.")


@router.post("/attempts/{attempt_id}/submit")
def submit(attempt_id: int, body: Answers | None = None, uid=Depends(student)):
    with transaction() as c:
        row = locked(c, attempt_id, uid)
        if row["status"] == "IN_PROGRESS":
            record(c, row, body)
            grade(c, attempt_id, "SUBMITTED")
            row = locked(c, attempt_id, uid)
        return row


@router.get("/attempts/{attempt_id}/result")
def result(attempt_id: int, uid=Depends(student)):
    with transaction() as c:
        row = locked(c, attempt_id, uid)
        if row["status"] == "IN_PROGRESS":
            raise HTTPException(409, "Bài thi chưa kết thúc.")
        return row
