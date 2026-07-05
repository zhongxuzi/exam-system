from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import Comment, User
from ..schemas import CommentCreate, CommentResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/comments", tags=["教师批注"])


def _to_response(c: Comment, users: dict):
    teacher = users.get(c.teacher_id) if c.teacher_id else None
    student = users.get(c.user_id) if c.user_id else None
    return {
        "comment_id": c.comment_id,
        "exam_id": c.exam_id,
        "question_id": c.question_id,
        "user_id": c.user_id,
        "teacher_id": c.teacher_id,
        "content": c.content,
        "type": c.type or "general",
        "is_read": c.is_read if c.is_read is not None else False,
        "teacher_name": teacher.name if teacher else None,
        "student_name": student.name if student else None,
        "created_at": c.created_at,
    }


@router.get("/", response_model=List[CommentResponse])
async def get_comments(
    exam_id: Optional[str] = None,
    question_id: Optional[str] = None,
    user_id: Optional[str] = None,
    type: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Comment)
    if exam_id:
        query = query.filter(Comment.exam_id == exam_id)
    if question_id:
        query = query.filter(Comment.question_id == question_id)
    if user_id:
        query = query.filter(Comment.user_id == user_id)
    if type:
        query = query.filter(Comment.type == type)
    if keyword:
        query = query.filter(Comment.content.contains(keyword))
    # 学生只能看自己的批注
    if current_user.role == 'student':
        query = query.filter(Comment.user_id == current_user.user_id)
    comments = query.order_by(Comment.created_at.desc()).offset(skip).limit(limit).all()

    # 加载用户信息
    uids = set()
    for c in comments:
        if c.user_id:
            uids.add(c.user_id)
        if c.teacher_id:
            uids.add(c.teacher_id)
    users = {u.user_id: u for u in db.query(User).filter(User.user_id.in_(uids)).all()} if uids else {}

    return [_to_response(c, users) for c in comments]


@router.post("/", response_model=CommentResponse)
async def create_comment(
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    # 校验学生用户存在
    student = db.query(User).filter(User.user_id == comment_data.user_id).first()
    if not student:
        raise HTTPException(status_code=400, detail="学生用户不存在")

    comment = Comment(
        exam_id=comment_data.exam_id,
        question_id=comment_data.question_id,
        user_id=comment_data.user_id,
        teacher_id=current_user.user_id,
        content=comment_data.content,
        type=comment_data.type or "general"
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)

    # 标记有新通知（前端可通过轮询检查）
    users = {current_user.user_id: current_user, student.user_id: student}
    return _to_response(comment, users)


@router.delete("/{comment_id}")
async def delete_comment(
    comment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    comment = db.query(Comment).filter(Comment.comment_id == comment_id).first()
    if not comment:
        raise HTTPException(status_code=404, detail="批注不存在")
    db.delete(comment)
    db.commit()
    return {"message": "删除成功"}


@router.get("/unread-count")
async def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取未读批注数量"""
    from ..models import Comment
    count = db.query(Comment).filter(
        Comment.user_id == current_user.user_id,
        Comment.is_read == False
    ).count()
    return {"count": count}

@router.put("/{comment_id}/read")
async def mark_as_read(
    comment_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """标记批注为已读"""
    from ..models import Comment
    comment = db.query(Comment).filter(
        Comment.comment_id == comment_id,
        Comment.user_id == current_user.user_id
    ).first()
    if comment:
        comment.is_read = True
        db.commit()
    return {"message": "已标记已读"}
