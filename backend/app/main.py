from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.db.mongo import close_client, ensure_indexes
from app.routers import files, folders, storage


@asynccontextmanager
async def lifespan(app: FastAPI):
    await ensure_indexes()
    yield
    close_client()


app = FastAPI(title="Cloud Storage API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().origins,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(files.router)
app.include_router(folders.router)
app.include_router(storage.router)


@app.get("/health", tags=["meta"])
async def health():
    return {"status": "ok"}
