import random as rnd
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from pydantic import BaseModel, Field

from ..database import get_db
from ..models import Exam, ExamRecord, Question, User, WrongQuestion
from ..schemas import ExamCreate, ExamResponse, ExamSubmit, ExamRecordResponse, ExamSubmitResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/exams", tags=["考试"])


class ManualGradeRequest(BaseModel):
    score: float = Field(..., ge=0)
    feedback: Optional[str] = None


def _normalize_answer(ans) -> str:
    """标准化答案，用于对比"""
    if ans is None:
        return ""
    if isinstance(ans, list):
        return ",".join(sorted([str(x).strip().upper() for x in ans]))
    s = str(ans).strip().upper()
    # multiple_choice 支持逗号分隔，排序后再对比
    if "," in s:
        parts = [p.strip() for p in s.split(",") if p.strip()]
        return ",".join(sorted(parts))
    return s


def _to_response(exam: Exam) -> dict:
    """将 Exam 转为响应 dict，包含 question_count"""
    return {
        "exam_id": exam.exam_id,
        "title": exam.title,
        "subject": exam.subject,
        "description": exam.description,
        "duration": exam.duration or 0,
        "total_score": exam.total_score or 0,
        "question_count": len(exam.question_ids) if exam.question_ids else 0,
        "status": exam.status,
        "start_time": exam.start_time,
        "end_time": exam.end_time,
        "created_at": exam.created_at,
    }


@router.get("/", response_model=List[ExamResponse])
async def get_exams(
    status: Optional[str] = None,
    subject: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Exam)
    if status:
        query = query.filter(Exam.status == status)
    if subject:
        query = query.filter(Exam.subject == subject)
    exams = query.order_by(Exam.created_at.desc()).offset(skip).limit(limit).all()
    return [_to_response(e) for e in exams]


@router.post("/", response_model=ExamResponse)
async def create_exam(
    exam_data: ExamCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    # 验证题目
    if not exam_data.question_ids:
        raise HTTPException(status_code=400, detail="至少选择一道题目")

    for qid in exam_data.question_ids:
        question = db.query(Question).filter(Question.question_id == qid).first()
        if not question:
            raise HTTPException(status_code=400, detail=f"题目 {qid} 不存在")

    exam = Exam(
        title=exam_data.title,
        subject=exam_data.subject,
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
    return _to_response(exam)


@router.get("/ranking")
async def get_score_ranking(
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """成绩排名"""
    from sqlalchemy import func
    ranking = db.query(
        ExamRecord.user_id,
        func.avg(ExamRecord.score).label('avg_score'),
        func.count(ExamRecord.record_id).label('exam_count'),
        func.max(ExamRecord.score).label('max_score')
    ).group_by(ExamRecord.user_id).order_by(func.avg(ExamRecord.score).desc()).limit(limit).all()

    result = []
    for i, r in enumerate(ranking):
        user = db.query(User).filter(User.user_id == r.user_id).first()
        result.append({
            "rank": i + 1,
            "user_id": r.user_id,
            "name": user.name if user else "未知",
            "class_name": user.class_name if user else None,
            "avg_score": round(float(r.avg_score), 1),
            "exam_count": r.exam_count,
            "max_score": float(r.max_score)
        })
    return result


@router.get("/{exam_id}", response_model=ExamResponse)
async def get_exam(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    return _to_response(exam)


@router.get("/{exam_id}/questions")
async def get_exam_questions(
    exam_id: str,
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    if not exam.question_ids:
        return []

    questions = db.query(Question).filter(Question.question_id.in_(exam.question_ids)).all()
    # 按考试题目顺序返回
    question_map = {q.question_id: q for q in questions}
    result = [question_map[qid] for qid in exam.question_ids if qid in question_map]

    # 转为 dict 以便后续处理
    result = [{
        "question_id": q.question_id,
        "type": q.type,
        "content": q.content,
        "options": q.options,
        "score": q.score if hasattr(q, 'score') else None,
    } for q in result]

    # 防作弊：题目乱序
    shuffle = request.query_params.get("shuffle", "false") == "true"
    if shuffle:
        for q in result:
            if q.get("options") and q["type"] in ["single_choice", "multiple_choice"]:
                opts = list(enumerate(q["options"]))
                rnd.shuffle(opts)
                q["options"] = [o[1] for o in opts]
                # 记录乱序映射用于评分
                q["shuffle_map"] = {i: o[0] for i, o in enumerate(opts)}
        rnd.shuffle(result)

    return result


@router.post("/{exam_id}/submit", response_model=ExamSubmitResponse)
async def submit_exam(
    exam_id: str,
    submit_data: ExamSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    # 允许重考：删除旧记录（可选：也可以保留历史）
    existing = db.query(ExamRecord).filter(
        ExamRecord.exam_id == exam_id,
        ExamRecord.user_id == current_user.user_id
    ).first()
    if existing:
        db.delete(existing)
        db.commit()

    # 计算得分
    score = 0
    correct_count = 0
    wrong_count = 0
    correctness = {}
    question_scores = exam.question_scores or {}

    questions = db.query(Question).filter(Question.question_id.in_(exam.question_ids or [])).all()
    question_map = {q.question_id: q for q in questions}

    for qid, user_ans in (submit_data.answers or {}).items():
        question = question_map.get(qid)
        if not question:
            continue

        if question.type in ('single_choice', 'multiple_choice'):
            is_correct = _normalize_answer(user_ans) == _normalize_answer(question.answer)
        elif question.type == 'fill_blank':
            # 填空题：忽略首尾空格和大小写，支持多个空用|分隔
            user_parts = [p.strip().lower() for p in str(user_ans).split('|')]
            answer_parts = [p.strip().lower() for p in str(question.answer).split('|')]
            is_correct = user_parts == answer_parts
        else:
            # 主观题：简单包含匹配（后续可由老师批阅）
            is_correct = str(user_ans).strip().lower() == str(question.answer).strip().lower()

        correctness[qid] = is_correct
        # 更新题目统计
        question.total_attempts = (question.total_attempts or 0) + 1
        if is_correct:
            correct_count += 1
            score += question_scores.get(qid, 0)
            question.correct_count = (question.correct_count or 0) + 1
        else:
            wrong_count += 1
            # 自动加入错题本
            wq = db.query(WrongQuestion).filter(
                WrongQuestion.user_id == current_user.user_id,
                WrongQuestion.question_id == qid
            ).first()
            if wq:
                wq.retry_count = (wq.retry_count or 0) + 1
                wq.user_answer = str(user_ans)
                wq.exam_id = exam_id
            else:
                db.add(WrongQuestion(
                    user_id=current_user.user_id,
                    question_id=qid,
                    exam_id=exam_id,
                    user_answer=str(user_ans),
                    correct_answer=str(question.answer)
                ))

    # 创建考试记录
    record = ExamRecord(
        exam_id=exam_id,
        user_id=current_user.user_id,
        answers=submit_data.answers,
        correctness=correctness,
        score=score,
        duration=submit_data.duration,
        start_time=datetime.utcnow(),
        end_time=datetime.utcnow(),
        status="submitted"
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    # 构建逐题结果
    question_results = []
    for qid, is_correct in correctness.items():
        question = question_map.get(qid)
        if not question:
            continue
        question_results.append({
            "question_id": qid,
            "content": question.content,
            "type": question.type,
            "difficulty": question.difficulty,
            "options": question.options or [],
            "user_answer": submit_data.answers.get(qid, ""),
            "correct_answer": question.answer or "",
            "is_correct": is_correct,
            "score": question_scores.get(qid, 0),
            "analysis": question.analysis or "",  # 解析
            "knowledge_points": question.knowledge_points or [],
        })

    # 错题 WebSocket 广播
    if wrong_count > 0:
        try:
            from ..websocket_manager import manager
            wrong_qs = db.query(WrongQuestion).filter(
                WrongQuestion.exam_id == exam_id,
                WrongQuestion.user_id == current_user.user_id
            ).all()
            await manager.send_to_user(current_user.user_id, {
                "type": "wrong_questions_updated",
                "data": {
                    "count": len(wrong_qs),
                    "exam_id": exam_id
                }
            })
        except Exception:
            pass

    return {
        "record_id": record.record_id,
        "score": score,
        "total_score": exam.total_score or 0,
        "correct_count": correct_count,
        "wrong_count": wrong_count,
        "message": "提交成功",
        "question_results": question_results
    }


@router.get("/{exam_id}/records", response_model=List[ExamRecordResponse])
async def get_exam_records(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取考试记录（学生只能看自己，教师/管理员看全部）"""
    query = db.query(ExamRecord).filter(ExamRecord.exam_id == exam_id)
    if current_user.role == "student":
        query = query.filter(ExamRecord.user_id == current_user.user_id)
    return query.order_by(ExamRecord.created_at.desc()).all()


@router.get("/{exam_id}/my-record", response_model=Optional[ExamRecordResponse])
async def get_my_exam_record(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取当前用户在该考试中的记录"""
    record = db.query(ExamRecord).filter(
        ExamRecord.exam_id == exam_id,
        ExamRecord.user_id == current_user.user_id
    ).order_by(ExamRecord.created_at.desc()).first()
    return record


@router.delete("/{exam_id}")
async def delete_exam(
    exam_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    # 先删除关联的成绩记录，避免外键约束错误
    from ..models import ExamRecord
    db.query(ExamRecord).filter(ExamRecord.exam_id == exam_id).delete()
    db.delete(exam)
    db.commit()
    return {"message": "删除成功"}


@router.post("/{exam_id}/grade/{record_id}")
async def manual_grade(
    exam_id: str,
    record_id: str,
    body: ManualGradeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """教师手动评分主观题"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    record = db.query(ExamRecord).filter(
        ExamRecord.record_id == record_id,
        ExamRecord.exam_id == exam_id
    ).first()
    if not record:
        raise HTTPException(status_code=404, detail="记录不存在")
    record.score = body.score
    if body.feedback:
        record.grade_comment = body.feedback
    db.commit()
    return {"message": "评分完成", "new_score": record.score}


@router.post("/{exam_id}/practice")
async def start_practice(
    exam_id: str,
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """练习模式（不限时，不记录成绩）"""
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")
    qids = exam.question_ids or []
    questions = db.query(Question).filter(Question.question_id.in_(qids)).all() if qids else []
    return {
        "exam_id": exam_id,
        "title": exam.title,
        "mode": "practice",
        "questions": [{
            "question_id": q.question_id,
            "type": q.type,
            "content": q.content,
            "options": q.options,
            "answer": q.answer,
            "analysis": q.analysis
        } for q in questions]
    }
