from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import Comment, User
from ..schemas import CommentCreate, CommentResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/comments", tags=["教师批注"])

@router.get("", response_model=List[CommentResponse])
async def get_comments(
    exam_id: Optional[str] = None,
    question_id: Optional[str] = None,
    user_id: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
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
    # 学生只能看自己的批注
    if current_user.role == 'student':
        query = query.filter(Comment.user_id == current_user.user_id)
    comments = query.offset(skip).limit(limit).all()
    return comments

@router.post("", response_model=CommentResponse)
async def create_comment(
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    comment = Comment(
        exam_id=comment_data.exam_id,
        question_id=comment_data.question_id,
        user_id=comment_data.user_id,
        teacher_id=current_user.user_id,
        content=comment_data.content
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment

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