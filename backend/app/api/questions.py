from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from ..database import get_db
from ..models import Question, User
from ..schemas import QuestionCreate, QuestionResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/questions", tags=["题库"])

@router.get("", response_model=List[QuestionResponse])
async def get_questions(
    tag: Optional[str] = None,
    difficulty: Optional[str] = None,
    type: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Question)

    if tag:
        query = query.filter(Question.tags.contains([tag]))
    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    if type:
        query = query.filter(Question.type == type)
    if keyword:
        query = query.filter(Question.content.contains(keyword))

    questions = query.offset(skip).limit(limit).all()
    return questions

@router.post("", response_model=QuestionResponse)
async def create_question(
    question_data: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    question = Question(
        type=question_data.type,
        content=question_data.content,
        options=question_data.options,
        answer=question_data.answer,
        analysis=question_data.analysis,
        knowledge_points=question_data.knowledge_points,
        tags=question_data.tags,
        difficulty=question_data.difficulty,
        created_by=current_user.user_id
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question

@router.get("/{question_id}", response_model=QuestionResponse)
async def get_question(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")
    return question

@router.put("/{question_id}", response_model=QuestionResponse)
async def update_question(
    question_id: str,
    question_data: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    for field, value in question_data.dict(exclude_unset=True).items():
        setattr(question, field, value)

    db.commit()
    db.refresh(question)
    return question

@router.delete("/{question_id}")
async def delete_question(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    db.delete(question)
    db.commit()
    return {"message": "删除成功"}

@router.get("/recommend", response_model=List[QuestionResponse])
async def recommend_questions(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 简单推荐：随机返回题目
    import random
    questions = db.query(Question).all()
    if len(questions) <= limit:
        return questions
    return random.sample(questions, limit)