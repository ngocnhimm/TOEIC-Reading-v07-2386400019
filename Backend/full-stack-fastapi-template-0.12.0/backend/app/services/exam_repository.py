from app.core.db import transaction
from app.services.word_parser import summary


def insert_exam(exam, filename, teacher_id):
    """Parse happens before this function. All writes in one transaction."""
    with transaction() as c:
        c.execute("""INSERT INTO dbo.exam(title,author_student_code,author_name,author_class,
                     duration_minutes,total_questions,source_filename,created_by)
                     OUTPUT INSERTED.id VALUES(%s,%s,%s,%s,%s,%s,%s,%s)""",
                  (exam["title"],exam["student_code"],exam["author_name"],exam["author_class"],
                   exam["duration"],exam["total"],filename,teacher_id))
        exam_id = c.fetchone()["id"]
        for p in exam["parts"]:
            pn = p["part_no"]
            c.execute("""INSERT INTO dbo.exam_part(exam_id,part_no,shuffle_questions,shuffle_options)
                         VALUES(%s,%s,%s,%s)""",(exam_id,pn,p["shuffle_questions"],p["shuffle_options"]))
            passage_ids = {}
            for g in p["passages"]:
                c.execute("""INSERT INTO dbo.passage(exam_id,part_no,start_question_no,end_question_no)
                             OUTPUT INSERTED.id VALUES(%s,%s,%s,%s)""",(exam_id,pn,g["start"],g["end"]))
                pid = c.fetchone()["id"]
                passage_ids[g["start"]] = pid
                for index, content in enumerate(g["contents"],1):
                    # Explicit hex-to-VARBINARY conversion avoids driver binary encoding ambiguity.
                    c.execute("""INSERT INTO dbo.passage_content(passage_id,position,content_type,
                                 text_content,image_data,image_mime) VALUES(%s,%s,%s,%s,CONVERT(varbinary(max),%s,2),%s)""",
                              (pid,index,content["type"],content["text"],content["image"].hex() if content["image"] is not None else None,content["mime"]))
            for q in p["questions"]:
                c.execute("""INSERT INTO dbo.question(exam_id,part_no,passage_id,question_no,question_text,
                             hint,explanation,shuffle_options_override)
                             OUTPUT INSERTED.id VALUES(%s,%s,%s,%s,%s,%s,%s,%s)""",
                          (exam_id,pn,passage_ids.get(q["passage_start"]),q["number"],q["text"],
                           q["hint"],q["explanation"],q["shuffle"]))
                qid = c.fetchone()["id"]
                for label, text in q["options"].items():
                    c.execute("""INSERT INTO dbo.answer_option(question_id,option_label,option_text,is_correct)
                                 VALUES(%s,%s,%s,%s)""",(qid,label,text,label==q["answer"]))
        return {"id":exam_id,"status":"DRAFT",**summary(exam)}


def list_exams(published_only=False):
    with transaction() as c:
        query = """SELECT id,title,author_student_code,duration_minutes,total_questions,
                   status,created_at,published_at FROM dbo.exam"""
        if published_only:
            query += " WHERE status='PUBLISHED'"
        c.execute(query+" ORDER BY id DESC")
        return c.fetchall()


def exam_detail(exam_id):
    with transaction() as c:
        c.execute("""SELECT id,title,author_student_code,author_name,author_class,duration_minutes,
                     total_questions,status,created_at,published_at FROM dbo.exam WHERE id=%s""",(exam_id,))
        exam=c.fetchone()
        if not exam:
            return None
        c.execute("SELECT * FROM dbo.exam_part WHERE exam_id=%s ORDER BY part_no",(exam_id,))
        exam["parts"]=c.fetchall()
        c.execute("SELECT * FROM dbo.passage WHERE exam_id=%s ORDER BY start_question_no",(exam_id,))
        passages=c.fetchall()
        c.execute("""SELECT pc.id,pc.passage_id,pc.position,pc.content_type,pc.text_content,pc.image_mime
                     FROM dbo.passage_content pc JOIN dbo.passage p ON p.id=pc.passage_id
                     WHERE p.exam_id=%s ORDER BY pc.passage_id,pc.position""",(exam_id,))
        contents=c.fetchall()
        for g in passages:
            g["contents"]=[{**x,"image_url":f"/api/v1/teacher/exams/{exam_id}/images/{x['id']}" if x["content_type"]=="IMAGE" else None}
                           for x in contents if x["passage_id"]==g["id"]]
        exam["passages"]=passages
        c.execute("""SELECT * FROM dbo.question WHERE exam_id=%s ORDER BY question_no""",(exam_id,))
        questions=c.fetchall()
        c.execute("""SELECT o.question_id,o.option_label,o.option_text,o.is_correct
                     FROM dbo.answer_option o JOIN dbo.question q ON q.id=o.question_id
                     WHERE q.exam_id=%s ORDER BY o.question_id,o.option_label""",(exam_id,))
        options=c.fetchall()
        for q in questions:
            q["options"]=[o for o in options if o["question_id"]==q["id"]]
            q["answer"]=next((o["option_label"] for o in q["options"] if o["is_correct"]),None)
        exam["questions"]=questions
        return exam
