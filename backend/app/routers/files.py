from typing import Literal

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.core.security import get_current_user
from app.db.mongo import get_db
from app.schemas.file import FileList, FileOut, FileUpdate, TextOut, UrlOut
from app.services import file_service

router = APIRouter(prefix="/files", tags=["files"])


@router.post("/upload", response_model=FileOut, status_code=201)
async def upload(file: UploadFile = File(...), folder_id: str | None = Form(None),
                 uid: str = Depends(get_current_user), db=Depends(get_db)):
    return await file_service.create_file(db, uid, file, folder_id or None)


@router.get("", response_model=FileList)
async def list_files(
    folder_id: str | None = None,
    search: str | None = Query(None, max_length=100),
    type: Literal["image", "pdf", "text", "document"] | None = None,
    sort_by: Literal["name", "created_at", "size"] = "created_at",
    order: Literal["asc", "desc"] = "desc",
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    uid: str = Depends(get_current_user), db=Depends(get_db),
):
    return await file_service.list_files(db, uid, folder_id, search, type, sort_by, order, skip, limit)


@router.get("/{file_id}/url", response_model=UrlOut)
async def get_url(file_id: str, download: bool = False,
                  uid: str = Depends(get_current_user), db=Depends(get_db)):
    return await file_service.file_url(db, uid, file_id, download)


@router.get("/{file_id}/text", response_model=TextOut)
async def get_text(file_id: str, uid: str = Depends(get_current_user), db=Depends(get_db)):
    return await file_service.file_text(db, uid, file_id)


@router.patch("/{file_id}", response_model=FileOut)
async def update(file_id: str, payload: FileUpdate,
                 uid: str = Depends(get_current_user), db=Depends(get_db)):
    return await file_service.update_file(db, uid, file_id, payload)


@router.delete("/{file_id}", status_code=204)
async def delete(file_id: str, uid: str = Depends(get_current_user), db=Depends(get_db)):
    await file_service.delete_file(db, uid, file_id)
