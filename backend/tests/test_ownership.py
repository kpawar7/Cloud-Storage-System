from app.core.security import get_current_user
from app.main import app

from .conftest import PNG, as_user, upload


def test_requires_authentication(client):
    app.dependency_overrides.pop(get_current_user)  # use the real Firebase check
    assert client.get("/files").status_code == 401
    assert client.get("/files", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_user_cannot_see_or_touch_another_users_file(client):
    file_id = upload(client, "alice").json()["id"]
    bob = as_user("bob")

    assert client.get("/files", headers=bob).json()["total"] == 0
    assert client.get(f"/files/{file_id}/url", headers=bob).status_code == 404
    assert client.patch(f"/files/{file_id}", json={"name": "x.png"}, headers=bob).status_code == 404
    assert client.delete(f"/files/{file_id}", headers=bob).status_code == 404
    assert client.deleted == []  # nothing was removed from cloud storage

    assert client.get("/files", headers=as_user("alice")).json()["total"] == 1


def test_user_cannot_use_another_users_folder(client):
    folder = client.post("/folders", json={"name": "Private"}, headers=as_user("alice")).json()
    bob = as_user("bob")
    assert upload(client, "bob", folder_id=folder["id"]).status_code == 404
    assert client.patch(f"/folders/{folder['id']}", json={"name": "Mine"}, headers=bob).status_code == 404
    assert client.delete(f"/folders/{folder['id']}", headers=bob).status_code == 404
    assert client.get("/folders", headers=bob).json() == []


def test_owner_can_delete_and_cloud_asset_is_removed(client):
    file_id = upload(client, "alice").json()["id"]
    assert client.delete(f"/files/{file_id}", headers=as_user("alice")).status_code == 204
    assert len(client.deleted) == 1


def test_storage_usage_is_per_user(client):
    upload(client, "alice")
    assert client.get("/storage/usage", headers=as_user("alice")).json()["file_count"] == 1
    assert client.get("/storage/usage", headers=as_user("bob")).json()["used"] == 0


def test_validation_rejects_spoofed_and_unsupported_files(client):
    assert upload(client, "alice", "virus.exe", b"MZ....").status_code == 415
    assert upload(client, "alice", "fake.png", b"not really a png").status_code == 415
    assert upload(client, "alice", "empty.txt", b"").status_code == 400
    assert upload(client, "alice", "notes.txt", b"hello world").status_code == 201


def test_duplicate_names_get_a_suffix(client):
    assert upload(client, "alice").json()["name"] == "pic.png"
    assert upload(client, "alice").json()["name"] == "pic (1).png"


def test_rename_keeps_extension(client):
    file_id = upload(client, "alice").json()["id"]
    r = client.patch(f"/files/{file_id}", json={"name": "holiday"}, headers=as_user("alice"))
    assert r.json()["name"] == "holiday.png"


def test_folder_cannot_move_into_its_own_subfolder(client):
    a = as_user("alice")
    parent = client.post("/folders", json={"name": "A"}, headers=a).json()
    child = client.post("/folders", json={"name": "B", "parent_id": parent["id"]}, headers=a).json()
    r = client.patch(f"/folders/{parent['id']}", json={"parent_id": child["id"]}, headers=a)
    assert r.status_code == 400


def test_deleting_folder_removes_nested_files(client):
    a = as_user("alice")
    parent = client.post("/folders", json={"name": "A"}, headers=a).json()
    child = client.post("/folders", json={"name": "B", "parent_id": parent["id"]}, headers=a).json()
    upload(client, "alice", folder_id=child["id"])
    assert client.delete(f"/folders/{parent['id']}", headers=a).status_code == 204
    assert len(client.deleted) == 1
    assert client.get("/folders", headers=a).json() == []
    assert client.get("/files", params={"search": "pic"}, headers=a).json()["total"] == 0
