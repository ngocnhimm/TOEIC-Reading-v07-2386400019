"""Run directly against the local TOEIC database. All test writes roll back."""
from contextlib import nullcontext
from unittest.mock import patch

from fastapi.testclient import TestClient
from app.api.deps import current_user
from app.api.routes import attempts
from app.core.db import transaction
from app.main import app


class RollbackTest(Exception):
    pass


def check(c):
    c.execute("SELECT TOP 1 CONVERT(varchar(36),id) uid FROM dbo.[user] WHERE is_superuser=0")
    uid = c.fetchone()["uid"]
    c.execute("""SELECT TOP 1 id FROM dbo.exam WHERE status='DRAFT' AND total_questions=100
                 AND NOT EXISTS (SELECT 1 FROM dbo.attempt WHERE exam_id=exam.id)""")
    eid = c.fetchone()["id"]
    app.dependency_overrides[current_user] = lambda: {"id": uid, "is_superuser": False}
    client = TestClient(app)
    start = f"/api/v1/exams/{eid}/attempts"
    assert client.post(start).status_code == 404
    c.execute("UPDATE dbo.exam SET status='PUBLISHED',published_at=SYSUTCDATETIME() WHERE id=%s", (eid,))
    response = client.post(start)
    assert response.status_code == 200, response.text[:300]
    data = response.json()
    path = f"/api/v1/attempts/{data['id']}"
    assert len(data["questions"]) == 100 and len(data["contents"]) == 27
    assert all(len(q["options"]) == 4 for q in data["questions"])
    assert not any(k in response.text for k in ('"is_correct"', '"hint"', '"explanation"'))
    assert client.post(start).json()["questions"] == data["questions"]
    assert client.get(path + "/result").status_code == 409
    images = [x for x in data["contents"] if x["content_type"] == "IMAGE"]
    assert len(images) == 15
    for image in images:
        r = client.get(path + f"/images/{image['id']}")
        assert r.status_code == 200 and r.content
    print("PASS draft, resume, 100 questions, 15 images")
    def save(answers):
        return client.patch(path + "/answers", json={"answers": answers}).status_code
    assert save({101: "X"}) == 422 and save({999: "A"}) == 422
    assert save({103: "B"}) == 200
    assert any(q["selected_option_label"] == "B" for q in client.get(path).json()["questions"])
    assert save({103: None}) == 200
    c.execute("""SELECT q.question_no,o.option_label FROM dbo.question q JOIN dbo.answer_option o
                 ON q.id=o.question_id WHERE q.exam_id=%s AND o.is_correct=1""", (eid,))
    key = {r["question_no"]: r["option_label"] for r in c.fetchall()}
    assert save({101: key[101]}) == 200
    wrong = "B" if key[102] == "A" else "A"
    result = client.post(path + "/submit", json={"answers": {102: wrong}}).json()
    assert [result[k] for k in ("correct_count","wrong_count","skipped_count")] == [1,1,98]
    assert save({103: "A"}) == 409
    assert client.post(path + "/submit").json() == client.get(path + "/result").json() == result
    print("PASS save, clear, grade, duplicate submission")
    for worker in (True, False):
        aid = client.post(start).json()["id"]
        path = f"/api/v1/attempts/{aid}"
        c.execute("""UPDATE dbo.attempt SET started_at=DATEADD(minute,-76,SYSUTCDATETIME()),
                     deadline_at=DATEADD(minute,-1,SYSUTCDATETIME()) WHERE id=%s""", (aid,))
        if worker:
            attempts.expire_due()
        assert save({101: key[101]}) == 409
        result = client.get(path + "/result").json()
        assert result["status"] == "AUTO_SUBMITTED" and result["skipped_count"] == 100
    print("PASS timeout and late answer rejection")


if __name__ == "__main__":
    try:
        with transaction() as cursor, patch.object(attempts, "transaction", lambda: nullcontext(cursor)):
            check(cursor)
            raise RollbackTest()
    except RollbackTest:
        print("PASS rollback")
    finally:
        app.dependency_overrides.clear()
