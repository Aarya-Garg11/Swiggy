import re
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..config import get_settings
from ..db import get_db
from ..deps import bearer
from ..seed import seed_student_demo
from ..services.state import build_state

router = APIRouter(prefix="/auth", tags=["Auth"])
STUDENT_DOMAIN = re.compile(r"@[a-z0-9.-]+\.(ac\.in|edu|edu\.in)$", re.I)


@router.post("/request-otp", response_model=schemas.OtpRequestOut, summary="Send a (simulated) verification code")
def request_otp(body: schemas.OtpRequest):
    return {"sent": True, "student_domain": bool(STUDENT_DOMAIN.search(body.email)), "demo_code": get_settings().demo_otp}


@router.post("/verify", response_model=schemas.AuthOut, summary="Sign in with a college email")
def verify(body: schemas.VerifyRequest, db: Session = Depends(get_db)):
    """With a correct code on a college domain the student is **verified** (student prices + badge).
    Without a code, the user signs in unverified."""
    email = body.email.lower()
    student_domain = bool(STUDENT_DOMAIN.search(email))
    if body.code is not None:
        if not student_domain:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "That isn't a college email (e.g. name@college.ac.in or .edu)")
        if body.code.strip() != get_settings().demo_otp:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "Incorrect code. For this demo the code is 1234")
    student = db.scalar(select(models.Student).where(models.Student.email == email))
    if student is None:
        student = models.Student(email=email, allergies=[], fasting=[])
        db.add(student)
        db.flush()
        seed_student_demo(db, student)
    student.verified = body.code is not None
    token = secrets.token_urlsafe(32)
    db.add(models.AuthSession(token=token, student_id=student.id))
    db.commit()
    return {"token": token, "state": build_state(db, student)}


@router.post("/logout", status_code=204, summary="End this session (data is kept)")
def logout(creds: HTTPAuthorizationCredentials | None = Depends(bearer), db: Session = Depends(get_db)):
    if creds:
        session = db.get(models.AuthSession, creds.credentials)
        if session:
            db.delete(session)
            db.commit()
