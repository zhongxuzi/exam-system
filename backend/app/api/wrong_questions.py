from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
import random

from ..database import get_db
from ..models import WrongQuestion, Question, User
from ..schemas import WrongQuestionResponse, WrongQuestionCreate, WrongQuestionNoteUpdate, QuestionResponse
from ..auth import get_current_user

router = APIRouter(prefix="/wrong-questions", tags=["错题"])


def _to_response(wq: WrongQuestion, question: Question = None):
    return {
        "wrong_question_id": wq.wrong_question_id,
        "question_id": wq.question_id,
        "exam_id": wq.exam_id,
        "user_answer": wq.user_answer,
        "correct_answer": wq.correct_answer,
        "notes": wq.notes,
        "retry_count": wq.retry_count or 0,
        "created_at": wq.created_at,
        "question": QuestionResponse.model_validate(question) if question else None,
    }


@router.get("/", response_model=List[WrongQuestionResponse])
async def get_wrong_questions(
    tag: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wrong_questions = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == current_user.user_id
    ).order_by(WrongQuestion.created_at.desc()).offset(skip).limit(limit).all()

    if not wrong_questions:
        return []

    qids = [w.question_id for w in wrong_questions]
    questions = {q.question_id: q for q in db.query(Question).filter(Question.question_id.in_(qids)).all()}

    result = []
    for w in wrong_questions:
        q = questions.get(w.question_id)
        if tag and q and (not q.tags or tag not in q.tags):
            continue
        result.append(_to_response(w, q))
    return result


@router.post("/")
async def add_wrong_question(
    payload: WrongQuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == current_user.user_id,
        WrongQuestion.question_id == payload.question_id
    ).first()
    if existing:
        existing.retry_count = (existing.retry_count or 0) + 1
        existing.user_answer = payload.user_answer
        existing.exam_id = payload.exam_id or existing.exam_id
        db.commit()
        return {"message": "已更新错题记录", "wrong_question_id": existing.wrong_question_id}

    wq = WrongQuestion(
        user_id=current_user.user_id,
        question_id=payload.question_id,
        exam_id=payload.exam_id,
        user_answer=payload.user_answer,
        correct_answer=payload.correct_answer
    )
    db.add(wq)
    db.commit()
    db.refresh(wq)
    return {"message": "添加成功", "wrong_question_id": wq.wrong_question_id}


@router.put("/{wrong_question_id}/notes")
async def update_notes(
    wrong_question_id: str,
    payload: WrongQuestionNoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wq = db.query(WrongQuestion).filter(
        WrongQuestion.wrong_question_id == wrong_question_id,
        WrongQuestion.user_id == current_user.user_id
    ).first()
    if not wq:
        raise HTTPException(status_code=404, detail="错题不存在")

    wq.notes = payload.notes
    db.commit()
    return {"message": "更新成功"}


@router.post("/{wrong_question_id}/retry")
async def mark_retry(
    wrong_question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """标记错题重练一次"""
    wq = db.query(WrongQuestion).filter(
        WrongQuestion.wrong_question_id == wrong_question_id,
        WrongQuestion.user_id == current_user.user_id
    ).first()
    if not wq:
        raise HTTPException(status_code=404, detail="错题不存在")
    wq.retry_count = (wq.retry_count or 0) + 1
    wq.last_retried_at = datetime.utcnow()
    db.commit()
    return {"message": "已记录", "retry_count": wq.retry_count}


@router.delete("/{wrong_question_id}")
async def remove_wrong_question(
    wrong_question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wq = db.query(WrongQuestion).filter(
        WrongQuestion.wrong_question_id == wrong_question_id,
        WrongQuestion.user_id == current_user.user_id
    ).first()
    if not wq:
        raise HTTPException(status_code=404, detail="错题不存在")

    db.delete(wq)
    db.commit()
    return {"message": "删除成功"}


@router.post("/retry")
async def retry_wrong_questions(
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """错题重练模式"""
    count = body.get("count", 5)
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    if not wrongs:
        return {"questions": [], "message": "没有错题"}

    selected = random.sample(wrongs, min(count, len(wrongs)))
    questions = []
    for w in selected:
        q = db.query(Question).filter(Question.question_id == w.question_id).first()
        if q:
            questions.append({
                "wrong_question_id": w.wrong_question_id,
                "question_id": q.question_id,
                "type": q.type,
                "content": q.content,
                "options": q.options,
                "previous_answer": w.user_answer,
                "correct_answer": w.correct_answer,
                "notes": w.notes
            })
            w.retry_count = (w.retry_count or 0) + 1
            w.last_retried_at = datetime.now()
    db.commit()
    return {"questions": questions}


@router.get("/analysis")
async def get_wrong_analysis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """错题分析统计"""
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    
    if not wrongs:
        return {"total": 0, "by_type": {}, "by_difficulty": {}, "by_knowledge": {}, "retry_progress": {}}
    
    # 按题型统计
    by_type = {}
    by_difficulty = {}
    by_knowledge = {}
    
    for w in wrongs:
        q = db.query(Question).filter(Question.question_id == w.question_id).first()
        if q:
            by_type[q.type] = by_type.get(q.type, 0) + 1
            by_difficulty[q.difficulty] = by_difficulty.get(q.difficulty, 0) + 1
            if q.knowledge_points:
                for kp in q.knowledge_points:
                    by_knowledge[kp] = by_knowledge.get(kp, 0) + 1
    
    # 重练进度
    retried = sum(1 for w in wrongs if (w.retry_count or 0) > 0)
    
    return {
        "total": len(wrongs),
        "by_type": by_type,
        "by_difficulty": by_difficulty,
        "by_knowledge": dict(sorted(by_knowledge.items(), key=lambda x: -x[1])[:10]),
        "retry_progress": {
            "total": len(wrongs),
            "retried": retried,
            "rate": round(retried / len(wrongs) * 100, 1) if wrongs else 0
        }
    }
