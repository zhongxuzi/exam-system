from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, cast, String as SqlString
from typing import List, Optional
import random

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
    subject: Optional[str] = None,
    knowledge_point: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取题目列表，支持多种筛选"""
    query = db.query(Question)

    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    if type:
        query = query.filter(Question.type == type)
    if subject:
        query = query.filter(Question.subject == subject)
    if keyword:
        query = query.filter(Question.content.contains(keyword))
    # JSON 字段过滤：使用字符串包含，兼容 MySQL JSON
    if tag:
        query = query.filter(cast(Question.tags, SqlString).contains(f'"{tag}"'))
    if knowledge_point:
        query = query.filter(cast(Question.knowledge_points, SqlString).contains(f'"{knowledge_point}"'))

    return query.order_by(Question.created_at.desc()).offset(skip).limit(limit).all()


# 注意：/recommend 必须放在 /{question_id} 之前，否则会被路由捕获
@router.get("/recommend", response_model=List[QuestionResponse])
async def recommend_questions(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """智能推荐题目"""
    questions = db.query(Question).all()
    if not questions:
        return []
    if len(questions) <= limit:
        return questions
    return random.sample(questions, limit)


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
        subject=question_data.subject,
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
    # 增加浏览次数
    question.view_count = (question.view_count or 0) + 1
    db.commit()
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
