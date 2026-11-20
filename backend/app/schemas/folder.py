from pydantic import BaseModel


class FolderOut(BaseModel):
    id: str
    name: str
    parent_id: str | None
    created_at: str


class FolderCreate(BaseModel):
    name: str
    parent_id: str | None = None


class FolderUpdate(BaseModel):
    """Send `name` to rename and/or `parent_id` to move (null = move to root)."""
    name: str | None = None
    parent_id: str | None = None
