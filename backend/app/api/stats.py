from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import Optional
from datetime import datetime, timedelta

from ..database import get_db
from ..models import Exam, ExamRecord, Question, User, WrongQuestion, Favorite
from ..auth import get_current_user
from ..cache import cache_get, cache_set

router = APIRouter(prefix="/stats", tags=["数据分析"])


@router.get("/overview")
async def get_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cache_key = f"stats:overview:{current_user.user_id}"
    cached = cache_get(cache_key)
    if cached:
        return cached

    total_questions = db.query(Question).count()
    total_exams = db.query(ExamRecord).filter(ExamRecord.user_id == current_user.user_id).count()
    total_favorites = db.query(Favorite).filter(Favorite.user_id == current_user.user_id).count()
    total_wrong = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).count()

    # 平均分
    records = db.query(ExamRecord).filter(ExamRecord.user_id == current_user.user_id).all()
    scores = [r.score or 0 for r in records if r.score is not None]
    avg_score = round(sum(scores) / len(scores), 1) if scores else 0

    # 学习天数
    study_days = len(set(r.created_at.strftime("%Y-%m-%d") for r in records))

    result = {
        "total_questions": total_questions,
        "total_exams": total_exams,
        "total_favorites": total_favorites,
        "total_wrong": total_wrong,
        "avg_score": avg_score,
        "study_days": study_days,
    }
    cache_set(cache_key, result, ttl=60)
    return result


@router.get("/scores")
async def get_score_stats(
    days: int = Query(30, ge=1, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cache_key = f"stats:scores:{current_user.user_id}:{days}"
    cached = cache_get(cache_key)
    if cached:
        return cached

    start_date = datetime.utcnow() - timedelta(days=days)
    records = db.query(ExamRecord).filter(
        ExamRecord.user_id == current_user.user_id,
        ExamRecord.created_at >= start_date
    ).order_by(ExamRecord.created_at.asc()).all()

    scores = [
        {"exam_id": r.exam_id, "score": r.score or 0, "date": r.created_at.isoformat()}
        for r in records
    ]
    valid = [r.score or 0 for r in records]
    avg_score = sum(valid) / len(valid) if valid else 0
    max_score = max(valid) if valid else 0
    min_score = min(valid) if valid else 0

    # 分数段分布
    distribution = {"0-60": 0, "60-70": 0, "70-80": 0, "80-90": 0, "90-100": 0}
    for s in valid:
        if s < 60:
            distribution["0-60"] += 1
        elif s < 70:
            distribution["60-70"] += 1
        elif s < 80:
            distribution["70-80"] += 1
        elif s < 90:
            distribution["80-90"] += 1
        else:
            distribution["90-100"] += 1

    result = {
        "scores": scores,
        "average": round(avg_score, 1),
        "max": max_score,
        "min": min_score,
        "count": len(records),
        "distribution": distribution,
    }
    cache_set(cache_key, result, ttl=60)
    return result


@router.get("/difficulty")
async def get_difficulty_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    question_ids = [w.question_id for w in wrongs]

    stats = {"easy": 0, "medium": 0, "hard": 0}
    if question_ids:
        questions = db.query(Question).filter(Question.question_id.in_(question_ids)).all()
        for q in questions:
            key = q.difficulty if q.difficulty in stats else "medium"
            stats[key] += 1
    return stats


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

    return [{"name": k, "count": v} for k, v in sorted(kp_stats.items(), key=lambda x: -x[1])]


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
        daily[day]["total_score"] += (r.score or 0)

    return [
        {
            "date": day,
            "exam_count": d["count"],
            "avg_score": round(d["total_score"] / d["count"], 1) if d["count"] else 0
        }
        for day, d in sorted(daily.items())
    ]


@router.get("/report")
async def get_learning_report(
    days: int = 30,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """生成学习报告"""
    from datetime import timedelta
    since = datetime.utcnow() - timedelta(days=days)

    records = db.query(ExamRecord).filter(
        ExamRecord.user_id == current_user.user_id,
        ExamRecord.created_at >= since
    ).all()

    wrongs = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == current_user.user_id,
        WrongQuestion.created_at >= since
    ).all()

    total_questions = 0
    total_correct = 0
    for r in records:
        if r.correctness:
            total_questions += len(r.correctness)
            total_correct += sum(1 for v in r.correctness.values() if v)

    return {
        "period": f"最近{days}天",
        "exam_count": len(records),
        "avg_score": round(sum(r.score for r in records) / len(records), 1) if records else 0,
        "max_score": max((r.score for r in records), default=0),
        "total_questions": total_questions,
        "total_correct": total_correct,
        "accuracy": round(total_correct / total_questions * 100, 1) if total_questions else 0,
        "wrong_count": len(wrongs),
        "study_days": len(set(r.created_at.date() for r in records if r.created_at)),
        "improvement": "进步" if len(records) >= 2 and records[-1].score > records[0].score else "稳定"
    }
