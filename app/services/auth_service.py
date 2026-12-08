from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.services.user_service import get_user_by_email
from app.models.user import User

_DUMMY_HASH = hash_password("senha-falsa-para-igualar-o-tempo")


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = get_user_by_email(db, email)
    if user is None:
        verify_password(password, _DUMMY_HASH)
        return None
    if not verify_password(password, user.hashed_password) or not user.is_active:
        return None
    return user
