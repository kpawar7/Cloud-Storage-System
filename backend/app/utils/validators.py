import os

import filetype
from fastapi import HTTPException

ALLOWED = {
    ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
    ".gif": "image/gif", ".webp": "image/webp",
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".txt": "text/plain", ".md": "text/markdown", ".csv": "text/csv",
    ".json": "application/json", ".log": "text/plain",
}
TEXT_EXTS = {".txt", ".md", ".csv", ".json", ".log"}


def validate_upload(filename: str, content: bytes, max_size: int) -> str:
    """Check size, extension AND real content. Returns the canonical MIME type."""
    ext = os.path.splitext(filename)[1].lower()
    if ext not in ALLOWED:
        raise HTTPException(415, f"{ext or 'This'} files aren't supported")
    if not content:
        raise HTTPException(400, "This file is empty")
    if len(content) > max_size:
        raise HTTPException(413, f"Files can be at most {max_size // (1024 * 1024)} MB")

    if ext in TEXT_EXTS:
        head = content[:65536]
        if b"\x00" in head:
            raise HTTPException(415, "This file isn't valid text")
        try:
            head.decode("utf-8")
        except UnicodeDecodeError as e:
            # Tolerate a multi-byte character cut by the 64 KB sample boundary
            if len(head) == len(content) or e.start < len(head) - 4:
                raise HTTPException(415, "This file isn't valid text")
    else:
        kind = filetype.guess(content)
        if kind is None or kind.mime != ALLOWED[ext]:
            raise HTTPException(415, "The file's content doesn't match its extension")
    return ALLOWED[ext]


def resource_type_for(mime: str) -> str:
    """Cloudinary keeps images and 'raw' files (PDF, text, Office) separately."""
    return "image" if mime.startswith("image/") else "raw"
