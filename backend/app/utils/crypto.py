"""
Symmetric encryption for sensitive data at rest (exchange API keys/secrets).

Uses Fernet (AES-128-CBC + HMAC) from the `cryptography` package. The key
comes from the EXCHANGE_ENCRYPTION_KEY env var - generate one with:

    python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"

and put it in backend/.env. If it's not set, a key is derived from
SECRET_KEY so the app still runs in dev, but a real deployment should
always set EXCHANGE_ENCRYPTION_KEY explicitly and keep it secret.
"""
import base64
import hashlib

from cryptography.fernet import Fernet, InvalidToken

from app.config import EXCHANGE_ENCRYPTION_KEY, SECRET_KEY


def _resolve_key() -> bytes:
    if EXCHANGE_ENCRYPTION_KEY:
        key = EXCHANGE_ENCRYPTION_KEY.encode()
        # Allow either a raw Fernet key or an arbitrary passphrase.
        try:
            Fernet(key)
            return key
        except (ValueError, InvalidToken):
            pass
    # Derive a stable 32-byte urlsafe-base64 key from SECRET_KEY as a fallback.
    digest = hashlib.sha256(SECRET_KEY.encode()).digest()
    return base64.urlsafe_b64encode(digest)


_fernet = Fernet(_resolve_key())


def encrypt_str(value: str) -> str:
    if value is None:
        return None
    return _fernet.encrypt(value.encode()).decode()


def decrypt_str(token: str) -> str:
    if token is None:
        return None
    try:
        return _fernet.decrypt(token.encode()).decode()
    except InvalidToken:
        return None
