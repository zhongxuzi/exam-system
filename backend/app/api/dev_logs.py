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
    current_user: User = Depends(require_role("developer", "admin"))
):
    """获取开发日志（仅管理员/开发者可查看）"""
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
    current_user: User = Depends(require_role("developer", "admin"))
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


@router.post("/sync-git")
async def sync_git_commits(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin"))
):
    """从 Git 仓库同步最近的提交记录到 DevLog"""
    try:
        from git import Repo, InvalidGitRepositoryError
    except ImportError:
        raise HTTPException(status_code=500, detail="GitPython 未安装，请执行 pip install GitPython")

    import os as _os
    # 尝试查找项目 Git 根目录
    candidates = [
        _os.path.abspath(_os.path.join(_os.path.dirname(__file__), "../../..")),
        _os.getcwd(),
    ]
    repo = None
    for path in candidates:
        try:
            repo = Repo(path, search_parent_directories=True)
            break
        except (InvalidGitRepositoryError, Exception):
            continue

    if not repo:
        raise HTTPException(status_code=400, detail="未找到 Git 仓库")

    try:
        commits = list(repo.iter_commits(max_count=limit))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"读取 Git 提交失败：{str(e)}")

    imported = 0
    skipped = 0
    for commit in commits:
        commit_sha = commit.hexsha
        # 检查是否已存在
        existing = db.query(DevLog).filter(DevLog.commit_id == commit_sha).first()
        if existing:
            skipped += 1
            continue

        # 从提交消息猜测模块
        message = (commit.message or "").strip()
        first_line = message.split("\n")[0]
        module = "other"
        module_keywords = {
            "question": ["题库", "question", "题目"],
            "exam": ["考试", "exam", "试卷"],
            "favorite": ["收藏", "favorite"],
            "wrong_question": ["错题", "wrong"],
            "plan": ["计划", "plan", "reminder"],
            "social": ["社交", "social", "community", "帖", "讨论"],
            "comment": ["批注", "comment", "评论"],
            "analysis": ["分析", "analysis", "stats", "report"],
            "ai": ["ai", "gpt", "llm", "chat"],
        }
        for mod, kws in module_keywords.items():
            if any(kw.lower() in first_line.lower() for kw in kws):
                module = mod
                break

        # 提取变更文件
        try:
            files = list(commit.stats.files.keys())[:20]
        except Exception:
            files = []

        # 提交者名称
        author_name = commit.author.name if commit.author else "unknown"

        log = DevLog(
            user_id=current_user.user_id,
            module=module,
            commit_id=commit_sha[:12],  # 短 SHA
            files=files,
            description=f"[{author_name}] {first_line[:200]}"
        )
        db.add(log)
        imported += 1

    db.commit()
    return {
        "message": f"同步完成：新增 {imported} 条，跳过 {skipped} 条（已存在）",
        "imported": imported,
        "skipped": skipped,
        "total_scanned": len(commits)
    }
