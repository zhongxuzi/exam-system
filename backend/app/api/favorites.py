from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import json

from ..database import get_db
from ..models import Favorite, Question, User
from ..schemas import FavoriteCreate, FavoriteResponse, QuestionResponse
from ..auth import get_current_user
from ..websocket_manager import manager  # WebSocket ConnectionManager

router = APIRouter(prefix="/favorites", tags=["收藏"])


def _to_response(fav: Favorite, question: Question = None):
    return {
        "favorite_id": fav.favorite_id,
        "question_id": fav.question_id,
        "created_at": fav.created_at,
        "question": QuestionResponse.model_validate(question) if question else None,
    }


@router.get("/")
async def get_favorites(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Favorite).filter(
        Favorite.user_id == current_user.user_id
    )
    total = query.count()
    favorites = query.order_by(Favorite.created_at.desc()).offset(skip).limit(limit).all()

    if not favorites:
        return {"items": [], "total": total}

    qids = [f.question_id for f in favorites]
    questions = {q.question_id: q for q in db.query(Question).filter(Question.question_id.in_(qids)).all()}
    items = [_to_response(f, questions.get(f.question_id)) for f in favorites]
    return {"items": items, "total": total}


@router.post("/", response_model=FavoriteResponse)
async def add_favorite(
    favorite_data: FavoriteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    question = db.query(Question).filter(Question.question_id == favorite_data.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    existing = db.query(Favorite).filter(
        Favorite.user_id == current_user.user_id,
        Favorite.question_id == favorite_data.question_id
    ).first()
    if existing:
        return _to_response(existing, question)

    favorite = Favorite(
        user_id=current_user.user_id,
        question_id=favorite_data.question_id
    )
    db.add(favorite)
    db.commit()
    db.refresh(favorite)

    await manager.send_to_user(current_user.user_id, {
        "type": "favorite_added",
        "data": _to_response(favorite, question)
    })
    return _to_response(favorite, question)


@router.delete("/{favorite_id}")
async def remove_favorite(
    favorite_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    favorite = db.query(Favorite).filter(
        Favorite.favorite_id == favorite_id,
        Favorite.user_id == current_user.user_id
    ).first()
    if not favorite:
        raise HTTPException(status_code=404, detail="收藏不存在")

    db.delete(favorite)
    db.commit()

    await manager.send_to_user(current_user.user_id, {
        "type": "favorite_removed",
        "data": {"favorite_id": favorite_id, "question_id": favorite.question_id}
    })
    return {"message": "取消收藏成功"}


@router.delete("/by-question/{question_id}")
async def remove_favorite_by_question(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """按题目ID取消收藏"""
    favorite = db.query(Favorite).filter(
        Favorite.question_id == question_id,
        Favorite.user_id == current_user.user_id
    ).first()
    if not favorite:
        raise HTTPException(status_code=404, detail="未收藏该题目")

    db.delete(favorite)
    db.commit()

    await manager.send_to_user(current_user.user_id, {
        "type": "favorite_removed",
        "data": {"favorite_id": favorite.favorite_id, "question_id": favorite.question_id}
    })
    return {"message": "取消收藏成功"}