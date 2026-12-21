"""FastAPI entry point from the supplied template, adjusted for Phase 02 SQL Server."""
import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from app.api.routes.attempts import expire_due
import pymssql
from fastapi import FastAPI, Request
from fastapi.routing import APIRoute
from fastapi.responses import JSONResponse, RedirectResponse
from starlette.middleware.cors import CORSMiddleware
from app.api.main import api_router
from app.core.config import settings

log = logging.getLogger(__name__)

def custom_generate_unique_id(route: APIRoute) -> str:
    return f"{route.tags[0] if route.tags else 'app'}-{route.name}"

async def collect_expired():
    while True:
        try:
            await asyncio.to_thread(expire_due)
        except Exception:
            log.exception("Could not finalize expired attempts")
        await asyncio.sleep(10)


@asynccontextmanager
async def lifespan(app):
    task = asyncio.create_task(collect_expired())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task


app = FastAPI(lifespan=lifespan, title=settings.PROJECT_NAME,
              openapi_url=f"{settings.API_V1_STR}/openapi.json",
              generate_unique_id_function=custom_generate_unique_id)
app.add_middleware(CORSMiddleware,allow_origins=[settings.FRONTEND_HOST],
                   allow_credentials=True,allow_methods=["*"],allow_headers=["*"])
app.include_router(api_router,prefix=settings.API_V1_STR)

@app.exception_handler(pymssql.Error)
async def database_error(request:Request,exc:pymssql.Error):
    # No SQL params/password/image bytes disclosed to clients.
    log.error("SQL Server request failed: %s",type(exc).__name__)
    return JSONResponse(status_code=500,content={"detail":"SQL Server lỗi; giao dịch chưa hoàn tất đã được rollback. Kiểm tra kết nối và cấu trúc bảng."})

@app.get("/",include_in_schema=False)
def root():
    return RedirectResponse("/docs")
