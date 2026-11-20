from pydantic import BaseModel


class FileOut(BaseModel):
    id: str
    name: str
    size: int
    mime_type: str
    folder_id: str | None
    created_at: str


class FileList(BaseModel):
    items: list[FileOut]
    total: int


class FileUpdate(BaseModel):
    """Send `name` to rename and/or `folder_id` to move (null = move to root)."""
    name: str | None = None
    folder_id: str | None = None


class UrlOut(BaseModel):
    url: str
    expires_in: int


class TextOut(BaseModel):
    text: str
