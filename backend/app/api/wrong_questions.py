from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import WrongQuestion, Question, User
from ..schemas import WrongQuestionResponse
from ..auth import get_current_user

router = APIRouter(prefix="/wrong-questions", tags=["错题"])

@router.get("", response_model=List[WrongQuestionResponse])
async def get_wrong_questions(
    tag: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id)
    wrong_questions = query.offset(skip).limit(limit).all()
    return wrong_questions

@router.post("")
async def add_wrong_question(
    question_id: str,
    exam_id: Optional[str] = None,
    user_answer: Optional[str] = None,
    correct_answer: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 检查是否已存在
    existing = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == current_user.user_id,
        WrongQuestion.question_id == question_id
    ).first()
    if existing:
        existing.retry_count += 1
        db.commit()
        return {"message": "已更新错题记录"}

    wrong_question = WrongQuestion(
        user_id=current_user.user_id,
        question_id=question_id,
        exam_id=exam_id,
        user_answer=user_answer,
        correct_answer=correct_answer
    )
    db.add(wrong_question)
    db.commit()
    return {"message": "添加成功"}

@router.put("/{wrong_question_id}/notes")
async def update_notes(
    wrong_question_id: str,
    notes: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wrong_question = db.query(WrongQuestion).filter(
        WrongQuestion.wrong_question_id == wrong_question_id,
        WrongQuestion.user_id == current_user.user_id
    ).first()
    if not wrong_question:
        raise HTTPException(status_code=404, detail="错题不存在")

    wrong_question.notes = notes
    db.commit()
    return {"message": "更新成功"}

@router.delete("/{wrong_question_id}")
async def remove_wrong_question(
    wrong_question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wrong_question = db.query(WrongQuestion).filter(
        WrongQuestion.wrong_question_id == wrong_question_id,
        WrongQuestion.user_id == current_user.user_id
    ).first()
    if not wrong_question:
        raise HTTPException(status_code=404, detail="错题不存在")

    db.delete(wrong_question)
    db.commit()
    return {"message": "删除成功"}