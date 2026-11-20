import os

os.environ.update(
    MONGO_URI="mongodb://localhost:27017", CLOUDINARY_CLOUD_NAME="test",
    CLOUDINARY_API_KEY="k", CLOUDINARY_API_SECRET="s",
)

import pytest
from fastapi import Header
from fastapi.testclient import TestClient
from mongomock_motor import AsyncMongoMockClient

from app.core.security import get_current_user
from app.db.mongo import get_db
from app.main import app
from app.services import cloudinary_service

PNG = bytes.fromhex(
    "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489"
    "0000000d49444154789c6360f8cfc00000030100018d1a3a0a0000000049454e44ae426082"
)


def fake_user(x_test_user: str = Header(...)):
    return x_test_user


@pytest.fixture
def client(monkeypatch):
    db = AsyncMongoMockClient()["test"]
    deleted = []
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = fake_user
    counter = iter(range(10_000))
    monkeypatch.setattr(cloudinary_service, "upload_bytes",
                        lambda c, uid, ext, rt: {"public_id": f"users/{uid}/{next(counter)}", "format": "png" if rt == "image" else ""})
    monkeypatch.setattr(cloudinary_service, "delete_asset", lambda pid, rt: deleted.append(pid))
    monkeypatch.setattr(cloudinary_service, "signed_url", lambda *a, **k: "https://signed.example/file")
    c = TestClient(app)  # no context manager: lifespan (real MongoDB) is skipped
    c.deleted = deleted
    yield c
    app.dependency_overrides.clear()


def as_user(uid):
    return {"X-Test-User": uid}


def upload(client, uid, name="pic.png", content=PNG, folder_id=None):
    data = {"folder_id": folder_id} if folder_id else {}
    return client.post("/files/upload", files={"file": (name, content)}, data=data, headers=as_user(uid))
