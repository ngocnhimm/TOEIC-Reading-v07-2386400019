from fastapi import APIRouter
from app.api.routes import attempts, toeic, toeic_auth

api_router = APIRouter()

api_router.include_router(toeic_auth.router)
api_router.include_router(toeic.router)
api_router.include_router(attempts.router)
