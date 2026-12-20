from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from . import models
from .db import get_db

bearer = HTTPBearer(auto_error=False, description="Token from POST /api/auth/verify")


def current_student(creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)) -> models.Student:
    if creds is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Sign in first", headers={"WWW-Authenticate": "Bearer"})
    session = db.get(models.AuthSession, creds.credentials)
    student = db.get(models.Student, session.student_id) if session else None
    if student is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expired. Please sign in again", headers={"WWW-Authenticate": "Bearer"})
    return student
