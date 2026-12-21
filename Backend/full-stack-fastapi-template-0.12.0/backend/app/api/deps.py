"""Template OAuth2/JWT flow adapted to the existing SQL Server user table."""
from typing import Annotated
from uuid import UUID
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2PasswordBearer
from app.core.config import settings
from app.core.db import transaction
from app.core.security import ALGORITHM

oauth2 = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/login/access-token")


def current_user(token: Annotated[str, Depends(oauth2)]):
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        uid = str(UUID(payload["sub"]))
    except (jwt.InvalidTokenError, ValueError, KeyError, TypeError):
        raise HTTPException(401, "Token không hợp lệ", headers={"WWW-Authenticate":"Bearer"})
    with transaction() as c:
        c.execute("""SELECT CONVERT(varchar(36),id) id,email,full_name,is_active,is_superuser
                     FROM dbo.[user] WHERE id=%s""", (uid,))
        user = c.fetchone()
    if not user or not user["is_active"]:
        raise HTTPException(401, "Tài khoản không hoạt động.")
    return user


def teacher(user=Depends(current_user)):
    if not user["is_superuser"]:
        raise HTTPException(403, "Chức năng chỉ dành cho giảng viên.")
    return user
