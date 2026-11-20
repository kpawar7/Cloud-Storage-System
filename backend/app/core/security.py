from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as fb_auth

from .firebase import init_firebase

bearer = HTTPBearer(auto_error=False)


def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    """Verify the Firebase ID token and return the caller's UID.

    Every protected route depends on this, and every query filters on the
    returned UID, which is what enforces user-specific storage.
    """
    if creds is None:
        raise HTTPException(401, "Sign in to continue")
    try:
        init_firebase()
        decoded = fb_auth.verify_id_token(creds.credentials)
    except Exception:
        raise HTTPException(401, "Your session has expired. Sign in again")
    return decoded["uid"]
