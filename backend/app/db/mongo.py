from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import get_settings

_client: AsyncIOMotorClient | None = None


def get_db():
    global _client
    settings = get_settings()
    if _client is None:
        _client = AsyncIOMotorClient(settings.mongo_uri)
    return _client[settings.mongo_db]


async def ensure_indexes() -> None:
    db = get_db()
    await db.files.create_index([("owner_uid", 1), ("folder_id", 1)])
    await db.files.create_index([("owner_uid", 1), ("name_lower", 1)])
    await db.folders.create_index([("owner_uid", 1), ("parent_id", 1)])


def close_client() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None
