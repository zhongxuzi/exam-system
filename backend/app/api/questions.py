from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, cast, String as SqlString, func
from typing import List, Optional
import random
from uuid import uuid4
from pydantic import BaseModel, Field

from ..database import get_db
from ..models import Question, User
from ..schemas import QuestionCreate, QuestionResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/questions", tags=["题库"])


class BatchDeleteRequest(BaseModel):
    question_ids: List[str]


class BatchTagRequest(BaseModel):
    question_ids: List[str]
    tags: List[str]


class ImportQuestionsRequest(BaseModel):
    questions: List[dict]


class RandomQuestionsRequest(BaseModel):
    count: int = Field(default=10, ge=1, le=50)
    difficulty: Optional[str] = None
    knowledge_point: Optional[str] = None


@router.get("/subjects", response_model=List[str])
async def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取所有科目列表"""
    question_subjects = db.query(Question.subject).filter(Question.subject.isnot(None)).distinct().all()
    return sorted(set(s[0] for s in question_subjects if s[0]))


@router.get("/", response_model=List[QuestionResponse])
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
    all_questions = db.query(Question).order_by(func.random()).limit(100).all()
    if not all_questions:
        return []
    if len(all_questions) <= limit:
        return all_questions
    return random.sample(all_questions, limit)


@router.post("/", response_model=QuestionResponse)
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


@router.post("/batch-delete")
async def batch_delete_questions(
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量删除题目"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    ids = body.get("question_ids", [])
    if not ids:
        raise HTTPException(status_code=400, detail="请选择题目")
    deleted = db.query(Question).filter(Question.question_id.in_(ids)).delete()
    db.commit()
    return {"message": f"已删除 {deleted} 道题目"}


@router.post("/batch-tag")
async def batch_update_tags(
    body: BatchTagRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量修改标签"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    ids = body.question_ids
    tags = body.tags
    if not ids:
        raise HTTPException(status_code=400, detail="请选择题目")
    questions = db.query(Question).filter(Question.question_id.in_(ids)).all()
    for q in questions:
        q.tags = tags
    db.commit()
    return {"message": f"已更新 {len(questions)} 道题目标签"}


@router.post("/import")
async def import_questions(
    body: ImportQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量导入题目（JSON 格式）"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    questions_data = body.questions
    imported = 0
    for qd in questions_data:
        q = Question(
            question_id=str(uuid4()),
            type=qd.get("type", "single_choice"),
            content=qd.get("content", ""),
            options=qd.get("options", []),
            answer=qd.get("answer", ""),
            analysis=qd.get("analysis", ""),
            knowledge_points=qd.get("knowledge_points", []),
            tags=qd.get("tags", []),
            difficulty=qd.get("difficulty", "medium"),
            subject=qd.get("subject", ""),
            created_by=current_user.user_id
        )
        db.add(q)
        imported += 1
    db.commit()
    return {"message": f"成功导入 {imported} 道题目"}


@router.post("/random")
async def get_random_questions(
    body: RandomQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """随机抽题"""
    count = body.count
    difficulty = body.difficulty
    knowledge_point = body.knowledge_point

    query = db.query(Question)
    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    all_questions = query.all()

    if knowledge_point:
        all_questions = [q for q in all_questions if q.knowledge_points and knowledge_point in q.knowledge_points]

    selected = random.sample(all_questions, min(count, len(all_questions)))
    return [{
        "question_id": q.question_id,
        "type": q.type,
        "content": q.content,
        "options": q.options,
        "difficulty": q.difficulty,
        "knowledge_points": q.knowledge_points
    } for q in selected]
