from pathlib import Path
from sys import argv
import json
from app.services.word_parser import parse_docx,summary
if len(argv)!=2:
    raise SystemExit("Usage: python check_word.py path/to/tagged.docx")
print(json.dumps(summary(parse_docx(Path(argv[1]).read_bytes())),ensure_ascii=False,indent=2))
