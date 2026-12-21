"""Strict parser for the 2386400019 tagged Reading DOCX."""
from io import BytesIO
from zipfile import ZipFile
import re
from docx import Document
from docx.oxml.ns import qn

PREFIX = "2386400019"
LABELS = "ABCD"
TAG = re.compile(r"^\[(\d+)_([A-Z_]+)\]\s*(.*)$", re.S)
MAX_FILE = 20 * 1024 * 1024


class WordFormatError(ValueError):
    pass


def parse_docx(raw: bytes) -> dict:
    if not raw or len(raw) > MAX_FILE:
        raise WordFormatError("File phải có dung lượng từ 1 byte đến 20 MB.")
    try:
        with ZipFile(BytesIO(raw)) as z:
            if sum(i.file_size for i in z.infolist()) > 100 * 1024 * 1024:
                raise WordFormatError("DOCX giải nén vượt quá 100 MB.")
        doc = Document(BytesIO(raw))
    except WordFormatError:
        raise
    except Exception as exc:
        raise WordFormatError("File không phải DOCX hợp lệ.") from exc
    if doc.tables:
        raise WordFormatError("Sử dụng ảnh nhúng hoặc văn bản theo Tags, không dùng bảng Word.")
    rows = [(i, p) for i, p in enumerate(doc.paragraphs, 1)
            if p.text.strip() or p._p.xpath(".//w:drawing")]
    pos = 0

    def error(message):
        line = rows[pos][0] if pos < len(rows) else "cuối file"
        raise WordFormatError(f"Đoạn {line}: {message}")

    def tag_at():
        if pos >= len(rows):
            return None
        m = TAG.fullmatch(rows[pos][1].text.strip())
        if m and m[1] != PREFIX:
            error(f"MSSV tag phải là {PREFIX}.")
        return m[2] if m else None

    def read(tag, required=True, allow_image=False):
        nonlocal pos
        if tag_at() != tag:
            error(f"Thiếu hoặc sai [{PREFIX}_{tag}].")
        _, p = rows[pos]
        m = TAG.fullmatch(p.text.strip())
        value = m[3].strip()
        if required and not value:
            error(f"{tag} không được rỗng.")
        if p._p.xpath(".//w:drawing") and not allow_image:
            error(f"Ảnh không được đặt ở tag {tag}.")
        pos += 1
        return value, p

    def value(tag, required=True):
        return read(tag, required)[0]

    def number(tag):
        v = value(tag)
        if not v.isascii() or not v.isdecimal():
            error(f"{tag} phải là số nguyên.")
        return int(v)

    def boolean(tag):
        v = value(tag)
        if v not in ("true", "false"):
            error(f"{tag} phải là true hoặc false.")
        return v == "true"

    def question(n, part_no, start=None):
        v = value("QUESTION")
        m = re.fullmatch(r"(\d+)(?:\s+(.*))?", v, re.S)
        if not m or int(m[1]) != n:
            error(f"Câu hỏi phải là {n}, tìm thấy {v[:80]}.")
        stem = (m[2] or "").strip() or None
        if part_no != 6 and not stem:
            error(f"Câu {n} thiếu nội dung.")
        options = {k: value(k) for k in LABELS}
        shuffle = boolean("SHUFFLE_OPTION") if tag_at() == "SHUFFLE_OPTION" else None
        answer = value("ANSWER")
        if answer not in options:
            error(f"Câu {n}: ANSWER phải là A/B/C/D.")
        hint, explanation = value("HINT"), value("EXPLANATION")
        if number("END_QUESTION") != n:
            error(f"END_QUESTION không khớp câu {n}.")
        return dict(number=n, text=stem, options=options, answer=answer, hint=hint,
                    explanation=explanation, shuffle=shuffle, passage_start=start)

    title = value("EXAM")
    identity = value("STUDENT").split("|")
    if len(identity) != 2 or not all(x.strip() for x in identity):
        error("STUDENT phải có Họ tên | Lớp.")
    name, class_name = [x.strip() for x in identity]
    if len(title) > 255 or len(name) > 255 or len(class_name) > 50:
        error("Thông tin đề vượt giới hạn database.")
    duration, total = number("DURATION"), number("TOTAL_QUESTIONS")
    if duration != 75 or total != 100:
        error("Reading v07 cần 75 phút và 100 câu.")
    parts = []
    for pn, first, last in [(5,101,130),(6,131,146),(7,147,200)]:
        if number("PART") != pn:
            error(f"Thiếu Part {pn} hoặc sai thứ tự.")
        sq, so = boolean("SHUFFLE_QUESTION"), boolean("SHUFFLE_OPTION")
        if pn != 5 and sq:
            error("Không được hoán vị câu hỏi Part 6/7.")
        part = dict(part_no=pn, shuffle_questions=sq, shuffle_options=so,
                    passages=[], questions=[])
        n = first
        while n <= last:
            if pn == 5:
                part["questions"].append(question(n, pn))
                n += 1
                continue
            group = value("PASSAGE")
            m = re.fullmatch(r"(\d+)-(\d+)", group)
            if not m or int(m[1]) != n or not n <= int(m[2]) <= last:
                error(f"Nhóm bài đọc sai phạm vi, cần bắt đầu tại câu {n}.")
            end = int(m[2])
            components = []
            while tag_at() == "CONTENT_TYPE":
                kind = value("CONTENT_TYPE")
                if kind not in ("TEXT", "IMAGE"):
                    error("CONTENT_TYPE phải là TEXT hoặc IMAGE.")
                text, paragraph = read("CONTENT", required=False, allow_image=True)
                drawings = paragraph._p.xpath(".//a:blip")
                if kind == "TEXT":
                    if drawings:
                        error("CONTENT TEXT chứa ảnh.")
                    chunks = [text] if text else []
                    while pos < len(rows) and tag_at() is None:
                        p = rows[pos][1]
                        if p.text.strip().startswith("[2386400019_") or p._p.xpath(".//w:drawing"):
                            error("Nội dung TEXT chứa tag hoặc ảnh sai định dạng.")
                        chunks.append(p.text)
                        pos += 1
                    text = "\n".join(chunks).strip()
                    if not text:
                        error("CONTENT TEXT rỗng.")
                    components.append(dict(type="TEXT", text=text, image=None, mime=None))
                else:
                    if text or len(drawings) != 1:
                        error("CONTENT IMAGE cần đúng một ảnh nhúng.")
                    rid = drawings[0].get(qn("r:embed"))
                    rel = doc.part.related_parts.get(rid) if rid else None
                    if rel is None or rel.content_type not in ("image/png", "image/jpeg"):
                        error("Ảnh phải là PNG/JPEG nhúng trong Word.")
                    components.append(dict(type="IMAGE", text=None, image=rel.blob,
                                           mime=rel.content_type))
            if not components:
                error("Nhóm bài đọc thiếu CONTENT.")
            if value("END_PASSAGE") != group:
                error("END_PASSAGE không khớp phạm vi.")
            if pn == 6:
                markers = [int(x) for c in components if c["type"] == "TEXT"
                           for x in re.findall(r"\{\{(\d+)\}\}", c["text"])]
                if any(c["type"] != "TEXT" for c in components) or markers != list(range(n, end+1)):
                    error("Part 6 phải có đúng marker điền khuyết theo số câu.")
            part["passages"].append(dict(start=n, end=end, contents=components))
            for k in range(n, end+1):
                part["questions"].append(question(k, pn, n))
            n = end + 1
        parts.append(part)
    if value("END_EXAM") != title or pos != len(rows):
        error("END_EXAM không khớp hoặc còn dữ liệu thừa.")
    return dict(title=title, student_code=PREFIX, author_name=name, author_class=class_name,
                duration=duration, total=total, parts=parts)


def summary(exam):
    parts = exam["parts"]
    contents = [c for p in parts for g in p["passages"] for c in g["contents"]]
    return dict(title=exam["title"], total_questions=sum(len(p["questions"]) for p in parts),
                total_options=sum(len(q["options"]) for p in parts for q in p["questions"]),
                total_passages=sum(len(p["passages"]) for p in parts),
                total_contents=len(contents), total_images=sum(c["type"] == "IMAGE" for c in contents),
                parts={str(p["part_no"]): len(p["questions"]) for p in parts})
