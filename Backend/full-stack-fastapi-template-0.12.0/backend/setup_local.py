"""Create local .env and teacher/student accounts (never plaintext passwords in database)."""
from pathlib import Path
from getpass import getpass
import secrets
import json
from uuid import uuid4

root=Path(__file__).resolve().parent
env=root/".env"
if not env.exists():
    db_password=getpass("SQL Server password (sa): ")
    if not db_password:
        raise SystemExit("Mật khẩu SQL Server không được rỗng.")
    values={"SQL_HOST":"127.0.0.1","SQL_PORT":"14331","SQL_DATABASE":"TOEIC_2386400019",
            "SQL_USER":"sa","SQL_PASSWORD":db_password,"SECRET_KEY":secrets.token_hex(32)}
    # Password is only saved in local ignored .env, not source code.
    env.touch(mode=0o600,exist_ok=False)
    env.write_text("".join(f"{k}={json.dumps(v,ensure_ascii=False)}\n" for k,v in values.items()),encoding="utf-8")
    print("Created private local .env (do not commit).")

from app.core.db import transaction
from app.core.security import get_password_hash

with transaction() as c:
    c.execute("SELECT DB_NAME() db")
    print("Connected:",c.fetchone()["db"])
for email,name,teacher in [("teacher@example.com","Giảng viên",True),("student@example.com","Sinh viên thử nghiệm",False)]:
    with transaction() as c:
        c.execute("SELECT is_superuser,is_active FROM dbo.[user] WHERE email=%s",(email,))
        existing=c.fetchone()
        if existing:
            if bool(existing["is_superuser"]) != teacher or not existing["is_active"]:
                raise SystemExit(f"Account {email} already exists with incompatible role/status.")
            print("Account already exists:",email)
            continue
        password=getpass(f"New password for {email} (>=8 chars): ")
        if len(password)<8 or len(password)>128:
            raise SystemExit("Password must be 8–128 characters. Rerun setup to continue.")
        if password!=getpass("Confirm password: "):
            raise SystemExit("Passwords do not match. Rerun setup.")
        c.execute("""INSERT INTO dbo.[user](id,email,hashed_password,full_name,is_active,is_superuser)
                     VALUES(%s,%s,%s,%s,1,%s)""",(str(uuid4()),email,get_password_hash(password),name,teacher))
        print("Created:",email)
print("SETUP SUCCESS")
