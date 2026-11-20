from fastapi import APIRouter, Depends

from app.core.config import get_settings
from app.core.security import get_current_user
from app.db.mongo import get_db
from app.schemas.storage import UsageOut
from app.services.file_service import used_bytes

router = APIRouter(prefix="/storage", tags=["storage"])


@router.get("/usage", response_model=UsageOut)
async def usage(uid: str = Depends(get_current_user), db=Depends(get_db)):
    s = get_settings()
    return {
        "used": await used_bytes(db, uid), "quota": s.user_quota, "max_file_size": s.max_file_size,
        "file_count": await db.files.count_documents({"owner_uid": uid}),
        "folder_count": await db.folders.count_documents({"owner_uid": uid}),
    }
