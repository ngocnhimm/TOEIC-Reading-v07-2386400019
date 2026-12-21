"""Teacher import/review/edit/publish/statistics and public exam listing."""
from typing import Literal
from pathlib import Path
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Response
from pydantic import BaseModel, Field
from app.api.deps import teacher, current_user
from app.core.db import transaction
from app.services.word_parser import parse_docx, summary, WordFormatError, MAX_FILE
from app.services.exam_repository import insert_exam, list_exams, exam_detail

router = APIRouter(tags=["TOEIC"])

def read_word(file: UploadFile):
    if not (file.filename or "").lower().endswith(".docx"):
        raise HTTPException(422, "Chỉ nhận file Word .docx.")
    try:
        return parse_docx(file.file.read(MAX_FILE+1))
    except WordFormatError as exc:
        raise HTTPException(422,str(exc)) from exc

@router.get("/health")
def health():
    with transaction() as c:
        c.execute("SELECT DB_NAME() database_name, COUNT(*) table_count FROM sys.tables WHERE schema_id=SCHEMA_ID('dbo')")
        result = c.fetchone()
    return {"status":"ok",**result}

@router.post("/teacher/exams/validate")
def validate(file: UploadFile = File(...), user=Depends(teacher)):
    return {"valid":True,**summary(read_word(file))}

@router.post("/teacher/exams/import",status_code=201)
def import_word(file: UploadFile = File(...), user=Depends(teacher)):
    exam=read_word(file)
    name=Path((file.filename or "exam.docx").replace("\\","/")).name
    if len(name)>255:
        raise HTTPException(422,"Tên file vượt 255 ký tự.")
    return insert_exam(exam,name,user["id"])

@router.get("/teacher/exams")
def teacher_list(user=Depends(teacher)):
    return list_exams()

@router.get("/teacher/exams/{exam_id}")
def preview(exam_id:int,user=Depends(teacher)):
    result=exam_detail(exam_id)
    if not result:
        raise HTTPException(404,"Không tìm thấy đề thi.")
    return result

@router.get("/teacher/exams/{exam_id}/images/{content_id}")
def image(exam_id:int,content_id:int,user=Depends(teacher)):
    with transaction() as c:
        c.execute("""SELECT pc.image_data,pc.image_mime FROM dbo.passage_content pc
                     JOIN dbo.passage p ON p.id=pc.passage_id
                     WHERE p.exam_id=%s AND pc.id=%s AND pc.content_type='IMAGE'""",(exam_id,content_id))
        row=c.fetchone()
    if not row: raise HTTPException(404,"Không tìm thấy ảnh.")
    return Response(bytes(row["image_data"]),media_type=row["image_mime"])

class QuestionEdit(BaseModel):
    question_text: str | None = None
    hint: str = Field(min_length=1)
    explanation: str = Field(min_length=1)
    options: dict[Literal["A","B","C","D"],str]
    answer: Literal["A","B","C","D"]
    shuffle_options_override: bool | None = None

@router.put("/teacher/exams/{exam_id}/questions/{question_no}")
def edit_question(exam_id:int,question_no:int,body:QuestionEdit,user=Depends(teacher)):
    if set(body.options)!={"A","B","C","D"} or not all(v.strip() for v in body.options.values()) or not body.hint.strip() or not body.explanation.strip():
        raise HTTPException(422,"Cần 4 lựa chọn, gợi ý và giải thích không rỗng.")
    with transaction() as c:
        c.execute("SELECT status FROM dbo.exam WITH (UPDLOCK,HOLDLOCK) WHERE id=%s",(exam_id,))
        e=c.fetchone()
        if not e: raise HTTPException(404,"Không tìm thấy đề.")
        if e["status"]!="DRAFT": raise HTTPException(409,"Chỉ được sửa đề nháp.")
        c.execute("SELECT id,part_no FROM dbo.question WHERE exam_id=%s AND question_no=%s",(exam_id,question_no))
        q=c.fetchone()
        if not q: raise HTTPException(404,"Không tìm thấy câu hỏi.")
        if q["part_no"]!=6 and not (body.question_text or "").strip():
            raise HTTPException(422,"Nội dung câu hỏi không được rỗng.")
        c.execute("""UPDATE dbo.question SET question_text=%s,hint=%s,explanation=%s,shuffle_options_override=%s
                     WHERE id=%s""",(body.question_text,body.hint,body.explanation,body.shuffle_options_override,q["id"]))
        c.execute("UPDATE dbo.answer_option SET is_correct=0 WHERE question_id=%s",(q["id"],))
        for label,text in body.options.items():
            c.execute("UPDATE dbo.answer_option SET option_text=%s,is_correct=%s WHERE question_id=%s AND option_label=%s",
                      (text,label==body.answer,q["id"],label))
    return {"updated":True,"question_no":question_no}

@router.post("/teacher/exams/{exam_id}/publish")
def publish(exam_id:int,user=Depends(teacher)):
    with transaction() as c:
        c.execute("SELECT status,total_questions FROM dbo.exam WITH (UPDLOCK,HOLDLOCK) WHERE id=%s",(exam_id,))
        e=c.fetchone()
        if not e: raise HTTPException(404,"Không tìm thấy đề.")
        if e["status"]!="DRAFT": raise HTTPException(409,"Chỉ được xuất bản đề nháp.")
        c.execute("SELECT question_no FROM dbo.question WHERE exam_id=%s ORDER BY question_no",(exam_id,))
        if e["total_questions"]!=100 or [r["question_no"] for r in c.fetchall()]!=list(range(101,201)):
            raise HTTPException(422,"Đề chưa đủ 100 câu theo thứ tự.")
        c.execute("""SELECT q.id FROM dbo.question q LEFT JOIN dbo.answer_option o ON q.id=o.question_id
                     WHERE q.exam_id=%s GROUP BY q.id
                     HAVING COUNT(o.option_label)<>4 OR SUM(CASE WHEN o.is_correct=1 THEN 1 ELSE 0 END)<>1""",(exam_id,))
        if c.fetchone(): raise HTTPException(422,"Có câu thiếu lựa chọn hoặc đáp án đúng.")
        c.execute("UPDATE dbo.exam SET status='PUBLISHED',published_at=SYSUTCDATETIME() WHERE id=%s",(exam_id,))
    return {"id":exam_id,"status":"PUBLISHED"}

@router.get("/teacher/exams/{exam_id}/statistics")
def statistics(exam_id:int,user=Depends(teacher)):
    with transaction() as c:
        c.execute("SELECT id,title FROM dbo.exam WHERE id=%s",(exam_id,))
        exam=c.fetchone()
        if not exam: raise HTTPException(404,"Không tìm thấy đề.")
        c.execute("""SELECT COUNT(*) attempts,
                  CAST(AVG(100.0*correct_count/NULLIF(total_questions,0)) AS DECIMAL(5,2)) avg_percent
                  FROM dbo.attempt WHERE exam_id=%s AND status IN ('SUBMITTED','AUTO_SUBMITTED')""",(exam_id,))
        stats=c.fetchone()
        c.execute("""SELECT TOP(10) q.question_no,COUNT(*) incorrect_count
                     FROM dbo.attempt_question aq JOIN dbo.attempt a ON a.id=aq.attempt_id
                     JOIN dbo.question q ON q.id=aq.question_id
                     WHERE aq.exam_id=%s AND a.status IN ('SUBMITTED','AUTO_SUBMITTED')
                     AND aq.is_correct=0 AND aq.selected_option_label IS NOT NULL
                     GROUP BY q.question_no ORDER BY incorrect_count DESC,q.question_no""",(exam_id,))
        return {**exam,**stats,"top_wrong":c.fetchall()}

@router.get("/exams")
def student_list(user=Depends(current_user)):
    return list_exams(published_only=True)
