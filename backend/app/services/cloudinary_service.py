"""Thin wrapper around Cloudinary. All files use `authenticated` delivery so a
permanent public URL never exists; the API hands out short-lived signed URLs."""
import io
import logging
import time
import uuid

import cloudinary
import cloudinary.uploader
import cloudinary.utils
import httpx
from fastapi import HTTPException

from app.core.config import get_settings

log = logging.getLogger(__name__)
_configured = False
TEXT_PREVIEW_LIMIT = 200_000  # bytes


def _ensure() -> None:
    global _configured
    if not _configured:
        s = get_settings()
        cloudinary.config(
            cloud_name=s.cloudinary_cloud_name,
            api_key=s.cloudinary_api_key,
            api_secret=s.cloudinary_api_secret,
            secure=True,
        )
        _configured = True


def upload_bytes(content: bytes, owner_uid: str, ext: str, resource_type: str) -> dict:
    _ensure()
    public_id = f"users/{owner_uid}/{uuid.uuid4().hex}"
    if resource_type == "raw":
        public_id += ext  # raw assets keep their extension in the public id
    try:
        res = cloudinary.uploader.upload(
            io.BytesIO(content),
            public_id=public_id,
            resource_type=resource_type,
            type="authenticated",
            overwrite=False,
        )
    except Exception:
        log.exception("Cloudinary upload failed")
        raise HTTPException(502, "Cloud storage is unavailable. Try again in a moment")
    fmt = res.get("format", "") if resource_type == "image" else ""
    return {"public_id": res["public_id"], "format": fmt}


def signed_url(public_id: str, resource_type: str, fmt: str, download: bool, ttl: int) -> str:
    _ensure()
    opts = {
        "resource_type": resource_type,
        "type": "authenticated",
        "expires_at": int(time.time()) + ttl,
    }
    if download:
        opts["attachment"] = True
    return cloudinary.utils.private_download_url(public_id, fmt or "", **opts)


def delete_asset(public_id: str, resource_type: str) -> None:
    _ensure()
    try:
        res = cloudinary.uploader.destroy(
            public_id, resource_type=resource_type, type="authenticated", invalidate=True
        )
    except Exception:
        log.exception("Cloudinary delete failed")
        raise HTTPException(502, "Cloud storage is unavailable. Nothing was deleted")
    if res.get("result") not in ("ok", "not found"):
        raise HTTPException(502, "Cloud storage couldn't delete the file. Try again")


def fetch_text(url: str) -> str:
    """Server-side fetch so the browser never hits Cloudinary's CORS rules."""
    try:
        buf = b""
        with httpx.stream("GET", url, timeout=15, follow_redirects=True) as r:
            r.raise_for_status()
            for chunk in r.iter_bytes():
                buf += chunk
                if len(buf) >= TEXT_PREVIEW_LIMIT:
                    break
    except Exception:
        log.exception("Text preview fetch failed")
        raise HTTPException(502, "Couldn't load the preview")
    return buf[:TEXT_PREVIEW_LIMIT].decode("utf-8", errors="replace")
