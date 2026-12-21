"""Run either Phase 02 SQL file using the student's existing pymssql driver."""
import argparse
import getpass
import re
import sys
from pathlib import Path
import pymssql

BASE = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument("action", choices=["create", "check"])
args = parser.parse_args()
name = {"create": "01_create_toeic_database.sql", "check": "02_check_toeic_database.sql"}[args.action]
sql = (BASE / name).read_text(encoding="utf-8-sig")
password = getpass.getpass("SQL Server password (sa): ")
try:
    with pymssql.connect(server="127.0.0.1", port="14331", user="sa",
                         password=password, database="master",
                         charset="UTF-8", login_timeout=10, autocommit=True) as conn:
        with conn.cursor() as cursor:
            for batch in re.split(r"^\s*GO\s*$", sql, flags=re.MULTILINE | re.IGNORECASE):
                if not batch.strip():
                    continue
                cursor.execute(batch)
                while True:
                    if cursor.description:
                        print("\n" + " | ".join(col[0] for col in cursor.description))
                        for row in cursor.fetchall():
                            print(" | ".join("NULL" if v is None else str(v) for v in row))
                    if not cursor.nextset():
                        break
    print("\nSUCCESS:", args.action)
except pymssql.Error as exc:
    print("SQL Server error:", exc, file=sys.stderr)
    sys.exit(1)
