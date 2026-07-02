from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, Dict, List
from datetime import datetime, timedelta

from ..database import get_db
from ..models import Exam, ExamRecord, Question, User, WrongQuestion, Favorite
from ..auth import get_current_user

router = APIRouter(prefix="/stats", tags=["数据分析"])

@router.get("/overview")
async def get_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_questions = db.query(Question).count()
    total_exams = db.query(ExamRecord).filter(ExamRecord.user_id == current_user.user_id).count()
    total_favorites = db.query(Favorite).filter(Favorite.user_id == current_user.user_id).count()
    total_wrong = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).count()
    
    return {
        "total_questions": total_questions,
        "total_exams": total_exams,
        "total_favorites": total_favorites,
        "total_wrong": total_wrong
    }

@router.get("/scores")
async def get_score_stats(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    records = db.query(ExamRecord).filter(
        ExamRecord.user_id == current_user.user_id,
        ExamRecord.created_at >= start_date
    ).all()
    
    scores = [{"exam_id": r.exam_id, "score": r.score, "date": r.created_at.isoformat()} for r in records]
    avg_score = sum(r.score for r in records) / len(records) if records else 0
    max_score = max((r.score for r in records), default=0)
    min_score = min((r.score for r in records), default=0)
    
    return {
        "scores": scores,
        "average": round(avg_score, 1),
        "max": max_score,
        "min": min_score,
        "count": len(records)
    }

@router.get("/difficulty")
async def get_difficulty_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    question_ids = [w.question_id for w in wrongs]
    
    easy = medium = hard = 0
    if question_ids:
        questions = db.query(Question).filter(Question.question_id.in_(question_ids)).all()
        for q in questions:
            if q.difficulty == 'easy': easy += 1
            elif q.difficulty == 'medium': medium += 1
            else: hard += 1
    
    return {"easy": easy, "medium": medium, "hard": hard}

@router.get("/knowledge-points")
async def get_knowledge_point_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    question_ids = [w.question_id for w in wrongs]
    
    kp_stats = {}
    if question_ids:
        questions = db.query(Question).filter(Question.question_id.in_(question_ids)).all()
        for q in questions:
            if q.knowledge_points:
                for kp in q.knowledge_points:
                    kp_stats[kp] = kp_stats.get(kp, 0) + 1
    
    result = [{"name": k, "count": v} for k, v in sorted(kp_stats.items(), key=lambda x: -x[1])]
    return result

@router.get("/trend")
async def get_study_trend(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    start_date = datetime.utcnow() - timedelta(days=days)
    records = db.query(ExamRecord).filter(
        ExamRecord.user_id == current_user.user_id,
        ExamRecord.created_at >= start_date
    ).all()
    
    daily = {}
    for r in records:
        day = r.created_at.strftime("%Y-%m-%d")
        if day not in daily:
            daily[day] = {"count": 0, "total_score": 0}
        daily[day]["count"] += 1
        daily[day]["total_score"] += r.score
    
    trend = []
    for day in sorted(daily.keys()):
        d = daily[day]
        trend.append({
            "date": day,
            "exam_count": d["count"],
            "avg_score": round(d["total_score"] / d["count"], 1)
        })
    
    return trend