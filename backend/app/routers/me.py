from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db
from ..deps import current_student
from ..seed import reset_student
from ..services.state import build_state, today_local

router = APIRouter(tags=["Me"])


@router.get("/state", response_model=schemas.AppState, summary="Everything the app needs for the signed-in student")
def get_state(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    return build_state(db, me)


@router.patch("/profile", response_model=schemas.AppState, summary="Update profile, Safe Mode and feature switches")
def update_profile(body: schemas.ProfileUpdate, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(me, field, value)
    db.commit()
    return build_state(db, me)


@router.post("/fasting-today", response_model=schemas.AppState, summary="Turn fasting on/off for today only")
def fasting_today(body: schemas.FastingToday, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    me.fasting_override_date = None if body.value is None else today_local()
    me.fasting_override_value = body.value
    db.commit()
    return build_state(db, me)


@router.post("/demo/reset", response_model=schemas.AppState, summary="Erase this student's demo data and restart onboarding")
def demo_reset(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    reset_student(db, me)
    db.commit()
    return build_state(db, me)
