from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from app.core.config import settings
from app.core.db import transaction
from app.core.security import create_access_token, verify_password
from app.api.deps import current_user

router = APIRouter(tags=["login"])

@router.post("/login/access-token")
def login(form: OAuth2PasswordRequestForm = Depends()):
    with transaction() as c:
        c.execute("""SELECT CONVERT(varchar(36), id) id,hashed_password,is_active
                     FROM dbo.[user] WHERE email=%s""", (form.username.strip().lower(),))
        user = c.fetchone()
        if not user or not user["is_active"]:
            raise HTTPException(401, "Email hoặc mật khẩu không đúng.")
        ok, new_hash = verify_password(form.password, user["hashed_password"])
        if not ok:
            raise HTTPException(401, "Email hoặc mật khẩu không đúng.")
        if new_hash:
            c.execute("UPDATE dbo.[user] SET hashed_password=%s WHERE id=%s",(new_hash,user["id"]))
        return {"access_token":create_access_token(user["id"],timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)),
                "token_type":"bearer"}

@router.get("/users/me")
def me(user=Depends(current_user)):
    return user
