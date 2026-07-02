from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from ..database import get_db
from ..models import Exam, ExamRecord, Question, User
from ..schemas import ExamCreate, ExamResponse, ExamSubmit
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/exams", tags=["考试"])

@router.get("", response_model=List[ExamResponse])
async def get_exams(
    status: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Exam)
    if status:
        query = query.filter(Exam.status == status)
    exams = query.offset(skip).limit(limit).all()
    return exams

@router.post("", response_model=ExamResponse)
async def create_exam(
    exam_data: ExamCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    # 验证题目是否存在
    for qid in exam_data.question_ids:
        question = db.query(Question).filter(Question.question_id == qid).first()
        if not question:
            raise HTTPException(status_code=400, detail=f"题目 {qid} 不存在")

    exam = Exam(
        title=exam_data.title,
        description=exam_data.description,
        duration=exam_data.duration,
        total_score=exam_data.total_score,
        question_ids=exam_data.question_ids,
        question_scores=exam_data.question_scores,
        start_time=exam_data.start_time,
        end_time=exam_data.end_time,
        status="published",
        created_by=current_user.user_id
    )
    db.add(exam)
    db.commit()
    db.refresh(exam)
    return exam

@router.get("/{exam_id}", response_model=ExamResponse)
async def get_exam(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    return exam

@router.get("/{exam_id}/questions")
async def get_exam_questions(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    questions = db.query(Question).filter(Question.question_id.in_(exam.question_ids)).all()
    return questions

@router.post("/{exam_id}/submit")
async def submit_exam(
    exam_id: str,
    submit_data: ExamSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    # 检查是否已提交
    existing = db.query(ExamRecord).filter(
        ExamRecord.exam_id == exam_id,
        ExamRecord.user_id == current_user.user_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="已提交过该考试")

    # 计算得分（客观题自动评分）
    score = 0
    questions = db.query(Question).filter(Question.question_id.in_(exam.question_ids)).all()
    question_map = {q.question_id: q for q in questions}

    for qid, answer in submit_data.answers.items():
        question = question_map.get(qid)
        if question and question.type in ['single_choice', 'multiple_choice']:
            if answer == question.answer:
                score += exam.question_scores.get(qid, 0)

    # 创建考试记录
    record = ExamRecord(
        exam_id=exam_id,
        user_id=current_user.user_id,
        answers=submit_data.answers,
        score=score,
        start_time=datetime.utcnow(),
        end_time=datetime.utcnow(),
        status="submitted"
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {"record_id": record.record_id, "score": score, "message": "提交成功"}

@router.get("/{exam_id}/records")
async def get_exam_records(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    records = db.query(ExamRecord).filter(ExamRecord.exam_id == exam_id).all()
    return records