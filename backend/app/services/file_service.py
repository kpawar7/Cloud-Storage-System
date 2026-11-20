import os
import re

from fastapi import HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool

from app.core.config import get_settings
from app.services import cloudinary_service
from app.services.folder_service import require_folder
from app.utils.helpers import clean_name, iso, now, to_oid, unique_name
from app.utils.validators import resource_type_for, validate_upload

TYPE_FILTERS = {
    "image": {"mime_type": {"$regex": "^image/"}},
    "pdf": {"mime_type": "application/pdf"},
    "text": {"mime_type": {"$regex": "^text/|^application/json$"}},
    "document": {"mime_type": {"$regex": "^application/vnd\\."}},
}
SORT_FIELDS = {"name": "name_lower", "created_at": "created_at", "size": "size"}


def serialize_file(d) -> dict:
    return {
        "id": str(d["_id"]), "name": d["name"], "size": d["size"], "mime_type": d["mime_type"],
        "folder_id": d["folder_id"], "created_at": iso(d["created_at"]),
    }


async def get_owned_file(db, uid: str, file_id: str):
    doc = await db.files.find_one({"_id": to_oid(file_id, "File"), "owner_uid": uid})
    if not doc:
        raise HTTPException(404, "File not found")
    return doc


async def used_bytes(db, uid: str) -> int:
    agg = await db.files.aggregate(
        [{"$match": {"owner_uid": uid}}, {"$group": {"_id": None, "total": {"$sum": "$size"}}}]
    ).to_list(1)
    return agg[0]["total"] if agg else 0


async def create_file(db, uid: str, upload: UploadFile, folder_id: str | None):
    settings = get_settings()
    filename = clean_name(os.path.basename(upload.filename or ""))
    await require_folder(db, uid, folder_id)

    content = await upload.read(settings.max_file_size + 1)  # never buffer more than the cap
    mime = validate_upload(filename, content, settings.max_file_size)
    if await used_bytes(db, uid) + len(content) > settings.user_quota:
        raise HTTPException(413, f"Not enough space. Your limit is {settings.user_quota_mb} MB")

    ext = os.path.splitext(filename)[1].lower()
    rtype = resource_type_for(mime)
    stored = await run_in_threadpool(cloudinary_service.upload_bytes, content, uid, ext, rtype)

    name = await unique_name(db.files, uid, "folder_id", folder_id, filename)
    doc = {
        "owner_uid": uid, "name": name, "name_lower": name.lower(), "size": len(content),
        "mime_type": mime, "folder_id": folder_id, "public_id": stored["public_id"],
        "resource_type": rtype, "format": stored["format"], "created_at": now(),
    }
    try:
        doc["_id"] = (await db.files.insert_one(doc)).inserted_id
    except Exception:
        # Keep cloud and database consistent: don't leave an untracked upload behind
        await run_in_threadpool(cloudinary_service.delete_asset, stored["public_id"], rtype)
        raise HTTPException(500, "Couldn't save the file. Try again")
    return serialize_file(doc)


async def list_files(db, uid, folder_id, search, ftype, sort_by, order, skip, limit):
    query = {"owner_uid": uid}
    if search:
        query["name"] = {"$regex": re.escape(search), "$options": "i"}  # search spans all folders
    else:
        query["folder_id"] = folder_id
    if ftype:
        query.update(TYPE_FILTERS[ftype])
    direction = 1 if order == "asc" else -1
    total = await db.files.count_documents(query)
    cursor = db.files.find(query).sort(SORT_FIELDS[sort_by], direction).skip(skip).limit(limit)
    return {"items": [serialize_file(d) async for d in cursor], "total": total}


async def file_url(db, uid, file_id, download: bool) -> dict:
    f = await get_owned_file(db, uid, file_id)
    ttl = get_settings().signed_url_ttl_seconds
    url = await run_in_threadpool(
        cloudinary_service.signed_url, f["public_id"], f["resource_type"], f["format"], download, ttl)
    return {"url": url, "expires_in": ttl}


async def file_text(db, uid, file_id) -> dict:
    f = await get_owned_file(db, uid, file_id)
    if not (f["mime_type"].startswith("text/") or f["mime_type"] == "application/json"):
        raise HTTPException(415, "Only text files can be previewed as text")
    url = await run_in_threadpool(
        cloudinary_service.signed_url, f["public_id"], f["resource_type"], f["format"], False, 60)
    return {"text": await run_in_threadpool(cloudinary_service.fetch_text, url)}


async def update_file(db, uid, file_id, payload):
    f = await get_owned_file(db, uid, file_id)
    changes = {}
    dest = f["folder_id"]
    if "folder_id" in payload.model_fields_set:
        dest = await require_folder(db, uid, payload.folder_id)
        changes["folder_id"] = dest

    if "name" in payload.model_fields_set or "folder_id" in payload.model_fields_set:
        wanted = clean_name(payload.name) if payload.name is not None else f["name"]
        orig_ext = os.path.splitext(f["name"])[1]
        if os.path.splitext(wanted)[1].lower() != orig_ext.lower():
            wanted += orig_ext  # renames keep the original extension
        changes["name"] = await unique_name(db.files, uid, "folder_id", dest, wanted, f["_id"])
        changes["name_lower"] = changes["name"].lower()

    if changes:
        await db.files.update_one({"_id": f["_id"], "owner_uid": uid}, {"$set": changes})
        f.update(changes)
    return serialize_file(f)


async def delete_file(db, uid, file_id):
    f = await get_owned_file(db, uid, file_id)
    await run_in_threadpool(cloudinary_service.delete_asset, f["public_id"], f["resource_type"])
    await db.files.delete_one({"_id": f["_id"], "owner_uid": uid})
