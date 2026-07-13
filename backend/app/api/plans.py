from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import StudyPlan, User
from ..schemas import PlanCreate, PlanResponse, PlanUpdate
from ..auth import get_current_user

router = APIRouter(prefix="/plans", tags=["学习计划"])


class ReminderRequest(BaseModel):
    reminder_time: Optional[str] = None
    enabled: bool = True


def _compute_progress(tasks) -> int:
    if not tasks:
        return 0
    total = len(tasks)
    done = sum(1 for t in tasks if t.get("completed"))
    return int(done * 100 / total) if total else 0


@router.get("/", response_model=List[PlanResponse])
async def get_plans(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plans = db.query(StudyPlan).filter(
        StudyPlan.user_id == current_user.user_id
    ).order_by(StudyPlan.created_at.desc()).all()
    for p in plans:
        p.progress = _compute_progress(p.tasks)
    return plans


@router.post("/", response_model=PlanResponse)
async def create_plan(
    plan_data: PlanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = StudyPlan(
        user_id=current_user.user_id,
        title=plan_data.title,
        description=plan_data.description,
        tasks=plan_data.tasks or [],
        schedule=plan_data.schedule,
        start_date=plan_data.start_date,
        end_date=plan_data.end_date,
        progress=_compute_progress(plan_data.tasks)
    )
    db.add(plan)
    db.commit()
    db.refresh(plan)
    return plan


@router.get("/calendar")
async def get_calendar_data(
    month: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取日历视图数据"""
    plans = db.query(StudyPlan).filter(StudyPlan.user_id == current_user.user_id).all()
    calendar = {}
    for p in plans:
        tasks = p.tasks or []
        total = len(tasks)
        completed = sum(1 for t in tasks if t.get("completed"))
        date_key = str(p.start_date)[:10] if p.start_date else str(p.created_at)[:10]
        if date_key not in calendar:
            calendar[date_key] = []
        calendar[date_key].append({
            "plan_id": p.plan_id,
            "title": p.title,
            "progress": round(completed / total * 100) if total > 0 else 0,
            "total_tasks": total,
            "completed_tasks": completed
        })
    return calendar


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
    plan.progress = _compute_progress(plan.tasks)
    return plan


@router.put("/{plan_id}", response_model=PlanResponse)
async def update_plan(
    plan_id: str,
    plan_data: PlanUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    plan = db.query(StudyPlan).filter(
        StudyPlan.plan_id == plan_id,
        StudyPlan.user_id == current_user.user_id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="计划不存在")

    data = plan_data.dict(exclude_unset=True)
    for k, v in data.items():
        setattr(plan, k, v)
    plan.progress = _compute_progress(plan.tasks)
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


@router.post("/{plan_id}/remind")
async def set_reminder(
    plan_id: str,
    body: ReminderRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """设置学习计划提醒（含邮件通知）"""
    plan = db.query(StudyPlan).filter(
        StudyPlan.plan_id == plan_id,
        StudyPlan.user_id == current_user.user_id
    ).first()
    if not plan:
        raise HTTPException(status_code=404, detail="计划不存在")

    was_disabled = not plan.reminder_enabled
    plan.reminder_time = body.reminder_time
    plan.reminder_enabled = body.enabled
    db.commit()

    # 启用提醒时发送通知邮件
    if body.enabled and (was_disabled or body.reminder_time):
        try:
            from ..email_utils import send_plan_reminder_email
            tasks_text = [t.get("title", t.get("content", "")) for t in (plan.tasks or []) if isinstance(t, dict)]
            await send_plan_reminder_email(
                to=current_user.email,
                name=current_user.name or current_user.email,
                plan_title=plan.title,
                tasks=tasks_text
            )
        except Exception:
            pass  # 邮件发送失败不影响主要流程

    return {"message": "提醒已设置", "reminder_time": plan.reminder_time}
