from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from pydantic import BaseModel
import random

from ..database import get_db
from ..models import Question, WrongQuestion, User
from ..auth import get_current_user

router = APIRouter(prefix="/knowledge-points", tags=["知识点管理"])

class KnowledgePointResponse(BaseModel):
    name: str
    question_count: int
    mastery_level: float  # 0-100

@router.get("/", response_model=List[KnowledgePointResponse])
async def get_knowledge_points(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    questions = db.query(Question).all()
    kp_data = {}
    for q in questions:
        if q.knowledge_points:
            for kp in q.knowledge_points:
                if kp not in kp_data:
                    kp_data[kp] = {"total": 0, "wrong": 0}
                kp_data[kp]["total"] += 1
    
    # 获取用户错题
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    wrong_qids = {w.question_id for w in wrongs}
    wrong_questions = db.query(Question).filter(Question.question_id.in_(wrong_qids)).all() if wrong_qids else []
    for q in wrong_questions:
        if q.knowledge_points:
            for kp in q.knowledge_points:
                if kp in kp_data:
                    kp_data[kp]["wrong"] += 1
    
    result = []
    for name, data in kp_data.items():
        mastery = round((1 - data["wrong"] / data["total"]) * 100, 1) if data["total"] > 0 else 100
        result.append(KnowledgePointResponse(
            name=name,
            question_count=data["total"],
            mastery_level=mastery
        ))
    
    result.sort(key=lambda x: x.mastery_level)
    return result

@router.get("/map")
async def get_knowledge_map(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    questions = db.query(Question).all()
    kp_connections = {}
    all_kps = set()
    
    for q in questions:
        if q.knowledge_points and len(q.knowledge_points) > 1:
            for i, kp1 in enumerate(q.knowledge_points):
                all_kps.add(kp1)
                for kp2 in q.knowledge_points[i+1:]:
                    key = tuple(sorted([kp1, kp2]))
                    kp_connections[key] = kp_connections.get(key, 0) + 1
    
    nodes = [{"id": kp, "label": kp, "size": 1} for kp in all_kps]
    edges = [{"source": k[0], "target": k[1], "weight": v} for k, v in kp_connections.items()]
    
    return {"nodes": nodes, "edges": edges}

@router.get("/{name}/questions")
async def get_questions_by_knowledge_point(
    name: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    questions = db.query(Question).all()
    matched = [q for q in questions if q.knowledge_points and name in q.knowledge_points]
    return [
        {
            "question_id": q.question_id,
            "content": q.content[:100],
            "type": q.type,
            "difficulty": q.difficulty
        }
        for q in matched
    ]


@router.get("/recommend")
async def recommend_questions(
    limit: int = 10,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """基于薄弱知识点推荐题目"""
    # 获取用户错题涉及的知识点
    wrongs = db.query(WrongQuestion).filter(WrongQuestion.user_id == current_user.user_id).all()
    wrong_qids = {w.question_id for w in wrongs}
    wrong_questions = db.query(Question).filter(Question.question_id.in_(wrong_qids)).all() if wrong_qids else []

    weak_kps = {}
    for q in wrong_questions:
        if q.knowledge_points:
            for kp in q.knowledge_points:
                weak_kps[kp] = weak_kps.get(kp, 0) + 1

    if not weak_kps:
        # 没有错题，推荐新题
        questions = db.query(Question).limit(limit).all()
    else:
        # 优先推荐薄弱知识点的题目
        sorted_kps = sorted(weak_kps.items(), key=lambda x: -x[1])
        target_kps = [kp for kp, _ in sorted_kps[:3]]

        all_questions = db.query(Question).all()
        recommended = [q for q in all_questions
                      if q.knowledge_points and any(kp in q.knowledge_points for kp in target_kps)
                      and q.question_id not in wrong_qids]

        questions = random.sample(recommended, min(limit, len(recommended)))

    return [{
        "question_id": q.question_id,
        "type": q.type,
        "content": q.content,
        "options": q.options,
        "difficulty": q.difficulty,
        "knowledge_points": q.knowledge_points,
        "reason": "薄弱知识点强化" if weak_kps else "新题推荐"
    } for q in questions]