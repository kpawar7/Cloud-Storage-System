import firebase_admin
from firebase_admin import credentials

from .config import get_settings


def init_firebase() -> None:
    """Initialise the Firebase Admin SDK once (uses the private service account)."""
    if not firebase_admin._apps:
        cred = credentials.Certificate(get_settings().firebase_credentials_path)
        firebase_admin.initialize_app(cred)
