import os
import re
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException

INVALID_NAME = re.compile(r'[\\/:*?"<>|\x00-\x1f]')


def now() -> datetime:
    return datetime.now(timezone.utc)


def iso(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.isoformat()


def to_oid(value: str, what: str = "Item") -> ObjectId:
    """Malformed ids are reported as 'not found', same as ids owned by someone else."""
    try:
        return ObjectId(value)
    except (InvalidId, TypeError):
        raise HTTPException(404, f"{what} not found")


def clean_name(name: str | None) -> str:
    name = (name or "").strip()
    if not name or len(name) > 255 or INVALID_NAME.search(name):
        raise HTTPException(422, "Names can't be empty or contain \\ / : * ? \" < > |")
    return name


async def unique_name(collection, owner_uid, parent_field, parent_id, name, exclude_id=None) -> str:
    """Return `name`, or `name (1)`, `name (2)`... if a sibling already uses it."""
    query = {"owner_uid": owner_uid, parent_field: parent_id}
    if exclude_id is not None:
        query["_id"] = {"$ne": exclude_id}
    taken = {d["name"].lower() async for d in collection.find(query, {"name": 1})}
    stem, ext = os.path.splitext(name)
    candidate, n = name, 1
    while candidate.lower() in taken:
        candidate = f"{stem} ({n}){ext}"
        n += 1
    return candidate
