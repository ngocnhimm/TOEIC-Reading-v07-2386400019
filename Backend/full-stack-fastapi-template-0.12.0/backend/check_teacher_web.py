"""Run from the FastAPI backend with .venv/bin/python check_teacher_web.py.

Uses Chrome, the sibling Vite project and local SQL Server. Only run with a
development DB. The outer transaction always rolls back, but identity values
can advance. A separate loopback server never exposes the fixtures to port 5025.
"""
import json
import os
import secrets
import socket
import subprocess
import tempfile
import threading
import time
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch

import uvicorn
from docx import Document
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.db import transaction
from app.core.security import get_password_hash

BASE = Path(__file__).resolve().parent
WEB = BASE.parent / 'frontend'
ROOT = BASE.parents[2]
DOC = ROOT / '2386400019_Reading_v07.docx'
OUTPUT = ROOT / 'demo' / 'Giang-vien'


class FinishCheck(Exception):
    pass


def check(work):
    # Bind an available loopback port before compiling the client.
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        origin = f'http://127.0.0.1:{sock.getsockname()[1]}'
        dist = work / 'dist'
        subprocess.run([WEB / 'node_modules/.bin/vite', 'build', '--outDir', dist,
                        '--logLevel', 'warn'], cwd=WEB, check=True,
                       env={**os.environ, 'VITE_API_URL': origin})
        invalid = work / 'Thieu-dap-an-D.docx'
        doc = Document(DOC)
        next(p for p in doc.paragraphs if p.text.startswith('[2386400019_D]')).text = ''
        doc.save(invalid)
        secret = secrets.token_urlsafe(18)
        password_hash = get_password_hash(secret)
        suffix = secrets.token_hex(5)
        accounts = [f'{role}-{suffix}@example.com' for role in ('teacher', 'student')]
        OUTPUT.mkdir(exist_ok=True, parents=True)
        try:
            with transaction() as cursor:
                lock = threading.Lock()

                @contextmanager
                def test_transaction():
                    with lock:
                        yield cursor

                # Import the routes only after binding them to the test transaction.
                with patch('app.core.db.transaction', test_transaction):
                    from app.main import app
                    app.mount('/assets', StaticFiles(directory=dist / 'assets'))
                    @app.get('/{path:path}', include_in_schema=False)
                    def index(path: str):
                        return FileResponse(dist / 'index.html')

                    for i, email in enumerate(accounts):
                        cursor.execute("""INSERT INTO dbo.[user](email,hashed_password,full_name,is_active,is_superuser)
                                        VALUES(%s,%s,%s,1,%s)""",
                                       (email, password_hash, ['Giảng viên thử nghiệm', 'Sinh viên thử nghiệm'][i], i == 0))
                    server = uvicorn.Server(uvicorn.Config(app, lifespan='off', log_level='warning'))
                    thread = threading.Thread(target=server.run, kwargs={'sockets': [sock]}, daemon=True)
                    thread.start()
                    try:
                        for _ in range(100):
                            if server.started:
                                break
                            time.sleep(.1)
                        assert server.started
                        subprocess.run(['node', 'tests/teacher-live.cjs'], cwd=WEB,
                                       input=json.dumps(dict(origin=origin, teacher=accounts[0],
                                           student=accounts[1], password=secret, output=str(OUTPUT),
                                           valid=str(DOC), invalid=str(invalid))), text=True,
                                       timeout=420, check=True)
                    finally:
                        server.should_exit = True
                        thread.join(15)
                    raise FinishCheck
        except FinishCheck:
            print('PASS browser check rolled back', flush=True)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='reading-teacher-') as temp:
        check(Path(temp))
