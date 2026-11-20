from fastapi import HTTPException
from fastapi.concurrency import run_in_threadpool

from app.services import cloudinary_service
from app.utils.helpers import clean_name, iso, now, to_oid, unique_name


def serialize_folder(d) -> dict:
    return {"id": str(d["_id"]), "name": d["name"], "parent_id": d["parent_id"], "created_at": iso(d["created_at"])}


async def get_owned_folder(db, uid: str, folder_id: str):
    doc = await db.folders.find_one({"_id": to_oid(folder_id, "Folder"), "owner_uid": uid})
    if not doc:
        raise HTTPException(404, "Folder not found")
    return doc


async def require_folder(db, uid: str, folder_id: str | None) -> str | None:
    """Validate an optional destination folder belongs to the caller."""
    if folder_id is None:
        return None
    await get_owned_folder(db, uid, folder_id)
    return folder_id


async def create_folder(db, uid, name, parent_id):
    name = clean_name(name)
    await require_folder(db, uid, parent_id)
    name = await unique_name(db.folders, uid, "parent_id", parent_id, name)
    doc = {"owner_uid": uid, "name": name, "parent_id": parent_id, "created_at": now()}
    doc["_id"] = (await db.folders.insert_one(doc)).inserted_id
    return serialize_folder(doc)


async def list_folders(db, uid):
    cursor = db.folders.find({"owner_uid": uid}).sort("name", 1)
    return [serialize_folder(d) async for d in cursor]


async def descendant_ids(db, uid, folder_id: str) -> list[str]:
    """The folder itself plus every folder nested under it (breadth-first)."""
    found, frontier = [folder_id], [folder_id]
    while frontier:
        children = [str(d["_id"]) async for d in db.folders.find(
            {"owner_uid": uid, "parent_id": {"$in": frontier}}, {"_id": 1})]
        found += children
        frontier = children
    return found


async def update_folder(db, uid, folder_id, payload):
    folder = await get_owned_folder(db, uid, folder_id)
    changes = {}
    new_parent = folder["parent_id"]

    if "parent_id" in payload.model_fields_set:
        new_parent = payload.parent_id
        await require_folder(db, uid, new_parent)
        if new_parent is not None and new_parent in await descendant_ids(db, uid, folder_id):
            raise HTTPException(400, "A folder can't be moved into itself or one of its subfolders")
        changes["parent_id"] = new_parent

    if "name" in payload.model_fields_set or "parent_id" in payload.model_fields_set:
        wanted = clean_name(payload.name) if payload.name is not None else folder["name"]
        changes["name"] = await unique_name(db.folders, uid, "parent_id", new_parent, wanted, folder["_id"])

    if changes:
        await db.folders.update_one({"_id": folder["_id"], "owner_uid": uid}, {"$set": changes})
        folder.update(changes)
    return serialize_folder(folder)


async def delete_folder(db, uid, folder_id):
    """Delete a folder tree. Each file is removed from Cloudinary first, then from
    MongoDB, so a cloud failure stops the operation with no orphaned state."""
    await get_owned_folder(db, uid, folder_id)
    ids = await descendant_ids(db, uid, folder_id)
    async for f in db.files.find({"owner_uid": uid, "folder_id": {"$in": ids}}):
        await run_in_threadpool(cloudinary_service.delete_asset, f["public_id"], f["resource_type"])
        await db.files.delete_one({"_id": f["_id"], "owner_uid": uid})
    await db.folders.delete_many({"owner_uid": uid, "_id": {"$in": [to_oid(i) for i in ids]}})
