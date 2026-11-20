from fastapi import APIRouter, Depends

from app.core.security import get_current_user
from app.db.mongo import get_db
from app.schemas.folder import FolderCreate, FolderOut, FolderUpdate
from app.services import folder_service

router = APIRouter(prefix="/folders", tags=["folders"])


@router.post("", response_model=FolderOut, status_code=201)
async def create(payload: FolderCreate, uid: str = Depends(get_current_user), db=Depends(get_db)):
    return await folder_service.create_folder(db, uid, payload.name, payload.parent_id)


@router.get("", response_model=list[FolderOut])
async def list_all(uid: str = Depends(get_current_user), db=Depends(get_db)):
    """All of the caller's folders; the client builds the tree and breadcrumbs."""
    return await folder_service.list_folders(db, uid)


@router.patch("/{folder_id}", response_model=FolderOut)
async def update(folder_id: str, payload: FolderUpdate,
                 uid: str = Depends(get_current_user), db=Depends(get_db)):
    return await folder_service.update_folder(db, uid, folder_id, payload)


@router.delete("/{folder_id}", status_code=204)
async def delete(folder_id: str, uid: str = Depends(get_current_user), db=Depends(get_db)):
    await folder_service.delete_folder(db, uid, folder_id)
