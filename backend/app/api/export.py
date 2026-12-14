"""PDF 导出 API"""
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io

from ..database import get_db
from ..models import Exam, ExamRecord, Question, User, WrongQuestion
from ..auth import get_current_user, require_role
from ..pdf_export import generate_exam_pdf, generate_wrong_questions_pdf

router = APIRouter(prefix="/export", tags=["导出"])


@router.get("/exam/{exam_id}/pdf")
async def export_exam_pdf(
    exam_id: str,
    include_answers: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """导出考试试卷 PDF"""
    exam = db.query(Exam).filter(Exam.exam_id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="考试不存在")

    questions = db.query(Question).filter(
        Question.question_id.in_(exam.question_ids or [])
    ).all()

    questions_data = []
    for q in questions:
        questions_data.append({
            'content': q.content,
            'type': q.type,
            'options': q.options,
            'answer': q.answer,
            'analysis': q.analysis,
            'knowledge_points': q.knowledge_points
        })

    pdf_bytes = generate_exam_pdf(
        {'title': exam.title, 'description': exam.description,
         'duration': exam.duration, 'total_score': exam.total_score},
        questions_data,
        include_answers=include_answers
    )

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type='application/pdf',
        headers={'Content-Disposition': f'attachment; filename=exam_{exam_id}.pdf'}
    )


@router.get("/wrong-questions/pdf")
async def export_wrong_questions_pdf(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """导出错题本 PDF"""
    wrong_questions = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == current_user.user_id
    ).all()

    if not wrong_questions:
        raise HTTPException(status_code=404, detail="没有错题记录")

    wq_data = []
    for wq in wrong_questions:
        question = db.query(Question).filter(Question.question_id == wq.question_id).first()
        exam = db.query(Exam).filter(Exam.exam_id == wq.exam_id).first() if wq.exam_id else None
        wq_data.append({
            'content': question.content if question else '题目已删除',
            'type': question.type if question else 'unknown',
            'user_answer': wq.user_answer,
            'correct_answer': wq.correct_answer,
            'notes': wq.notes,
            'exam_title': exam.title if exam else ''
        })

    pdf_bytes = generate_wrong_questions_pdf(current_user.name, wq_data)

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type='application/pdf',
        headers={'Content-Disposition': f'attachment; filename=wrong_questions_{current_user.user_id}.pdf'}
    )


@router.get("/dev-logs/pdf")
async def export_dev_logs_pdf_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("developer", "admin"))
):
    """导出开发记录 PDF（仅管理员/开发者）"""
    from ..models import DevLog
    from ..pdf_export import generate_dev_logs_pdf

    logs = db.query(DevLog).order_by(DevLog.created_at.desc()).all()

    logs_data = []
    for log in logs:
        logs_data.append({
            'title': log.title or log.description or '',
            'content': log.content or '',
            'type': log.type or 'manual',
            'created_at': str(log.created_at)
        })

    pdf_bytes = generate_dev_logs_pdf(logs_data)

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type='application/pdf',
        headers={'Content-Disposition': 'attachment; filename=dev_logs.pdf'}
    )
