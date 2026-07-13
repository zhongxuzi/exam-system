from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import DevLog, User
from ..schemas import DevLogCreate, DevLogResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/dev-logs", tags=["开发记录"])


def _to_response(log: DevLog, users: dict):
    author = users.get(log.user_id)
    return {
        "log_id": log.log_id,
        "module": log.module,
        "commit_id": log.commit_id,
        "files": log.files,
        "description": log.description,
        "author": author.name if author else None,
        "created_at": log.created_at,
    }


@router.get("/", response_model=List[DevLogResponse])
async def get_dev_logs(
    module: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取开发日志（所有登录用户可查看）"""
    query = db.query(DevLog)
    if module:
        query = query.filter(DevLog.module == module)
    if keyword:
        from sqlalchemy import or_, cast, String as SqlString
        query = query.filter(or_(
            DevLog.description.like(f"%{keyword}%"),
            DevLog.commit_id.like(f"%{keyword}%"),
            cast(DevLog.files, SqlString).like(f"%{keyword}%"),
        ))
    logs = query.order_by(DevLog.created_at.desc()).offset(skip).limit(limit).all()

    uids = list({log.user_id for log in logs if log.user_id})
    users = {u.user_id: u for u in db.query(User).filter(User.user_id.in_(uids)).all()} if uids else {}
    return [_to_response(log, users) for log in logs]


@router.post("/", response_model=DevLogResponse)
async def create_dev_log(
    log_data: DevLogCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin", "teacher"))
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
    return _to_response(log, {current_user.user_id: current_user})


@router.get("/export")
async def export_dev_logs(
    format: str = "markdown",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """导出开发记录"""
    if current_user.role not in ['developer', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")

    from ..models import DevLog
    logs = db.query(DevLog).order_by(DevLog.created_at.desc()).all()

    if format == "markdown":
        lines = ["# 开发记录\n"]
        for log in logs:
            lines.append(f"## {log.module} - {log.created_at}\n")
            lines.append(f"**描述**: {log.description}\n")
            if log.files:
                lines.append(f"**文件**: {', '.join(log.files)}\n")
            lines.append("---\n")
        content = "\n".join(lines)
        return {"format": "markdown", "content": content}

    return {"logs": [{
        "log_id": l.log_id,
        "module": l.module,
        "description": l.description,
        "files": l.files,
        "created_at": str(l.created_at)
    } for l in logs]}


@router.get("/{log_id}", response_model=DevLogResponse)
async def get_dev_log(
    log_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    log = db.query(DevLog).filter(DevLog.log_id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="记录不存在")
    author = db.query(User).filter(User.user_id == log.user_id).first()
    return _to_response(log, {log.user_id: author} if author else {})


@router.delete("/{log_id}")
async def delete_dev_log(
    log_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin"))
):
    log = db.query(DevLog).filter(DevLog.log_id == log_id).first()
    if not log:
        raise HTTPException(status_code=404, detail="记录不存在")
    db.delete(log)
    db.commit()
    return {"message": "删除成功"}
