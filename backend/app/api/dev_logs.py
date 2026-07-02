from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import DevLog, User
from ..schemas import DevLogCreate, DevLogResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/dev-logs", tags=["开发记录"])

@router.get("", response_model=List[DevLogResponse])
async def get_dev_logs(
    module: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin"))
):
    query = db.query(DevLog)
    if module:
        query = query.filter(DevLog.module == module)
    logs = query.order_by(DevLog.created_at.desc()).offset(skip).limit(limit).all()
    return logs

@router.post("", response_model=DevLogResponse)
async def create_dev_log(
    log_data: DevLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin"))
):
    log = DevLog(
        user_id=current_user.user_id,
        module=log_data.module,
        commit_id=log_data.commit_id,
        files=log_data.files,
        description=log_data.description
    )
    db.add(log)
    db.commit()
    db.refresh(log)
    return log

@router.get("/{log_id}", response_model=DevLogResponse)
async def get_dev_log(
    log_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin"))
):
    log = db.query(DevLog).filter(DevLog.log_id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="记录不存在")
    return log