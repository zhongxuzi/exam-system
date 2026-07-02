from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..models import StudyPlan, User
from ..schemas import PlanCreate, PlanResponse
from ..auth import get_current_user

router = APIRouter(prefix="/plans", tags=["学习计划"])

@router.get("", response_model=List[PlanResponse])
async def get_plans(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plans = db.query(StudyPlan).filter(StudyPlan.user_id == current_user.user_id).all()
    return plans

@router.post("", response_model=PlanResponse)
async def create_plan(
    plan_data: PlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = StudyPlan(
        user_id=current_user.user_id,
        title=plan_data.title,
        tasks=plan_data.tasks,
        schedule=plan_data.schedule
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan

@router.get("/{plan_id}", response_model=PlanResponse)
async def get_plan(
    plan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = db.query(StudyPlan).filter(
        StudyPlan.plan_id == plan_id,
        StudyPlan.user_id == current_user.user_id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="计划不存在")
    return plan

@router.put("/{plan_id}", response_model=PlanResponse)
async def update_plan(
    plan_id: str,
    plan_data: PlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = db.query(StudyPlan).filter(
        StudyPlan.plan_id == plan_id,
        StudyPlan.user_id == current_user.user_id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="计划不存在")

    plan.title = plan_data.title
    plan.tasks = plan_data.tasks
    plan.schedule = plan_data.schedule
    db.commit()
    db.refresh(plan)
    return plan

@router.delete("/{plan_id}")
async def delete_plan(
    plan_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = db.query(StudyPlan).filter(
        StudyPlan.plan_id == plan_id,
        StudyPlan.user_id == current_user.user_id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="计划不存在")

    db.delete(plan)
    db.commit()
    return {"message": "删除成功"}