"""Run without SQL Server: python test_parser.py /path/to/tagged.docx."""
from pathlib import Path
from io import BytesIO
from sys import argv
from docx import Document
from app.services.word_parser import parse_docx,summary,WordFormatError

raw=Path(argv[1]).read_bytes()
data=summary(parse_docx(raw))
assert [data[k] for k in ("total_questions","total_options","total_passages","total_contents","total_images")]==[100,400,19,27,15]
assert data["parts"]=={"5":30,"6":16,"7":54}

def corrupt(old,new):
    doc=Document(BytesIO(raw))
    p=next(p for p in doc.paragraphs if p.text.startswith(old))
    p.text=new
    output=BytesIO()
    doc.save(output)
    return output.getvalue()
cases=[
    ("Missing option","[2386400019_D] yourself",""),
    ("Wrong number","[2386400019_QUESTION] 102","[2386400019_QUESTION] 103"),
    ("Wrong answer key","[2386400019_ANSWER] A","[2386400019_ANSWER] Z"),
    ("Missing hint","[2386400019_HINT]",""),
    ("Wrong MSSV","[2386400019_A] you","[111_A] you"),
    ("Wrong marker","Dear PGD Account Holder,","No markers."),
]
for label,old,new in cases:
    try: parse_docx(corrupt(old,new))
    except WordFormatError as error: print("PASS",label,":",error)
    else: raise AssertionError(f"Expected rejection: {label}")
print("PASS valid Word:",data)
