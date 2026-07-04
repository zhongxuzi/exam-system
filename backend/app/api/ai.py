from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import cast, String as SqlString, or_
from datetime import datetime

from ..database import get_db
from ..models import AIGeneration, AIConversation, Question, WrongQuestion, User
from ..schemas import (
    AIGenerateQuestionsRequest, AIChatRequest, AIAnalysisRequest,
    AIGenerateExamRequest, AIGenerateAnalysisRequest
)
from ..auth import get_current_user

router = APIRouter(prefix="/ai", tags=["AI 功能"])


# ==================== 模拟 AI 响应生成器（可替换为真实 OpenAI 调用） ====================

def _mock_generate_question(kp: str, type_: str, difficulty: str, idx: int):
    if type_ == "single_choice":
        return {
            "type": "single_choice",
            "content": f"【{difficulty}】关于「{kp}」的单选题 {idx+1}：以下哪项描述正确？",
            "options": [f"关于{kp}的说法A", f"关于{kp}的说法B", f"关于{kp}的说法C", f"关于{kp}的说法D"],
            "answer": "A",
            "analysis": f"本题考查 {kp} 的核心概念，选项 A 是正确答案。",
            "knowledge_points": [kp],
            "difficulty": difficulty,
        }
    elif type_ == "multiple_choice":
        return {
            "type": "multiple_choice",
            "content": f"【{difficulty}】关于「{kp}」的多选题 {idx+1}：以下哪些说法是正确的？",
            "options": [f"关于{kp}的说法A", f"关于{kp}的说法B", f"关于{kp}的说法C", f"关于{kp}的说法D"],
            "answer": "A,B",
            "analysis": f"本题考查 {kp} 的综合应用，A 和 B 都是正确的。",
            "knowledge_points": [kp],
            "difficulty": difficulty,
        }
    else:
        return {
            "type": "text",
            "content": f"【{difficulty}】请简述 {kp} 的主要内容和应用。",
            "answer": f"{kp} 的核心概念包括...（此处为参考答案）",
            "analysis": f"回答本题需要掌握 {kp} 的基本理论和应用场景。",
            "knowledge_points": [kp],
            "difficulty": difficulty,
        }


def _mock_chat_reply(message: str) -> str:
    keywords = {
        "数学": "数学学习需要多做题、多总结。建议从基础概念开始，逐步深入。",
        "英语": "英语学习重在积累。每天坚持阅读、听力、口语练习效果最佳。",
        "物理": "物理学习要理解概念，多做实验，把公式和实际现象联系起来。",
        "考试": "考试前要合理规划复习时间，重点复习错题和薄弱知识点。",
        "错题": "整理错题本非常重要，定期回顾并分析错误原因，避免重复犯错。",
    }
    for k, v in keywords.items():
        if k in message:
            return v
    return f"关于「{message}」，我建议你：\n1. 先理解基本概念\n2. 多做相关练习\n3. 遇到不懂的问题及时求助\n\n如需进一步帮助，请告诉我具体的学习难点。"


# ==================== API 端点 ====================

@router.post("/generate-questions")
async def generate_questions(
    request: AIGenerateQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 生成题目"""
    if request.count <= 0 or request.count > 50:
        raise HTTPException(status_code=400, detail="题目数量应在 1-50 之间")

    generated = [
        _mock_generate_question(request.knowledge_point, request.type, request.difficulty, i)
        for i in range(request.count)
    ]

    # 保存到题库
    saved_ids = []
    if request.save_to_bank and current_user.role in ("teacher", "admin"):
        for q_data in generated:
            q = Question(
                type=q_data["type"],
                content=q_data["content"],
                options=q_data.get("options"),
                answer=q_data["answer"],
                analysis=q_data["analysis"],
                knowledge_points=q_data.get("knowledge_points"),
                difficulty=q_data.get("difficulty", "medium"),
                created_by=current_user.user_id,
            )
            db.add(q)
            db.flush()
            saved_ids.append(q.question_id)
        db.commit()

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="question",
        prompt=f"生成 {request.count} 道 {request.knowledge_point} {request.difficulty} 难度 {request.type} 题目",
        result=generated,
        model="mock-ai",
        tokens_used=len(generated) * 100
    )
    db.add(generation)
    db.commit()
    db.refresh(generation)

    return {
        "questions": generated,
        "generation_id": generation.generation_id,
        "saved_ids": saved_ids,
    }


@router.post("/chat")
async def ai_chat(
    request: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 学习助手对话"""
    if not request.message or not request.message.strip():
        raise HTTPException(status_code=400, detail="消息内容不能为空")

    conversation = None
    messages = []

    if request.conversation_id:
        conversation = db.query(AIConversation).filter(
            AIConversation.conversation_id == request.conversation_id,
            AIConversation.user_id == current_user.user_id
        ).first()
        if conversation:
            messages = conversation.messages or []

    messages.append({
        "role": "user",
        "content": request.message,
        "timestamp": datetime.utcnow().isoformat()
    })

    reply = _mock_chat_reply(request.message)

    messages.append({
        "role": "assistant",
        "content": reply,
        "timestamp": datetime.utcnow().isoformat()
    })

    if conversation:
        conversation.messages = messages
    else:
        conversation = AIConversation(
            user_id=current_user.user_id,
            messages=messages
        )
        db.add(conversation)

    db.commit()
    db.refresh(conversation)

    return {
        "conversation_id": conversation.conversation_id,
        "reply": reply,
        "created_at": datetime.utcnow().isoformat(),
    }


@router.get("/conversations")
async def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取用户的对话历史"""
    convs = db.query(AIConversation).filter(
        AIConversation.user_id == current_user.user_id
    ).order_by(AIConversation.updated_at.desc()).all()
    return [
        {
            "conversation_id": c.conversation_id,
            "message_count": len(c.messages or []),
            "last_message": (c.messages or [{}])[-1].get("content", "") if c.messages else "",
            "updated_at": c.updated_at,
        }
        for c in convs
    ]


@router.get("/conversations/{conversation_id}")
async def get_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = db.query(AIConversation).filter(
        AIConversation.conversation_id == conversation_id,
        AIConversation.user_id == current_user.user_id
    ).first()
    if not conv:
        raise HTTPException(status_code=404, detail="对话不存在")
    return {
        "conversation_id": conv.conversation_id,
        "messages": conv.messages or [],
        "created_at": conv.created_at,
        "updated_at": conv.updated_at,
    }


@router.post("/analyze-wrong-questions")
async def analyze_wrong_questions(
    request: AIAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 错题诊断"""
    user_id = request.user_id or current_user.user_id

    wrong_questions = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == user_id
    ).all()

    if not wrong_questions:
        return {"analysis": None, "message": "暂无错题数据，请先参加考试"}

    qids = [w.question_id for w in wrong_questions]
    questions = db.query(Question).filter(Question.question_id.in_(qids)).all()

    # 统计弱点知识点
    kp_wrong_count = {}
    difficulty_count = {"easy": 0, "medium": 0, "hard": 0}
    for q in questions:
        if q.knowledge_points:
            for kp in q.knowledge_points:
                kp_wrong_count[kp] = kp_wrong_count.get(kp, 0) + 1
        difficulty_count[q.difficulty] = difficulty_count.get(q.difficulty, 0) + 1

    weak_points = sorted(kp_wrong_count.items(), key=lambda x: -x[1])[:5]
    analysis = {
        "total_wrong": len(wrong_questions),
        "weak_points": [{"name": k, "count": v} for k, v in weak_points],
        "difficulty_distribution": difficulty_count,
        "suggestions": [
            f"重点复习 {weak_points[0][0]}" if weak_points else "继续保持良好的学习状态",
            "建议每天回顾错题本 10-15 分钟",
            "针对薄弱知识点进行专项练习",
        ],
        "recommended_topics": [k for k, _ in weak_points[:3]],
    }

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="analysis",
        prompt="分析错题数据",
        result=analysis,
        model="mock-ai",
        tokens_used=500
    )
    db.add(generation)
    db.commit()

    return {"analysis": analysis, "generation_id": generation.generation_id}


@router.post("/generate-exam")
async def generate_exam(
    request: AIGenerateExamRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 智能组卷"""
    if not request.knowledge_points:
        raise HTTPException(status_code=400, detail="请至少指定一个知识点")

    # 根据知识点查询题目（JSON 字段字符串匹配）
    query = db.query(Question)
    filters = [
        cast(Question.knowledge_points, SqlString).contains(f'"{kp}"')
        for kp in request.knowledge_points
    ]
    query = query.filter(or_(*filters))
    matched = query.all()

    # 若不够，从题库补充
    if len(matched) < request.question_count:
        extra = db.query(Question).filter(
            ~Question.question_id.in_([q.question_id for q in matched])
        ).limit(request.question_count - len(matched)).all()
        matched = matched + extra

    matched = matched[:request.question_count]
    if not matched:
        raise HTTPException(status_code=400, detail="题库中没有可用题目，请先添加题目")

    per_score = request.total_score // len(matched)
    question_scores = {q.question_id: per_score for q in matched}
    # 处理余数
    remainder = request.total_score - per_score * len(matched)
    if remainder > 0 and matched:
        question_scores[matched[0].question_id] += remainder

    exam_data = {
        "title": request.title or f"AI 智能组卷 - {', '.join(request.knowledge_points[:3])}",
        "description": f"涵盖知识点：{', '.join(request.knowledge_points)}",
        "duration": request.duration,
        "total_score": request.total_score,
        "question_ids": [q.question_id for q in matched],
        "question_scores": question_scores,
        "questions": [
            {
                "question_id": q.question_id,
                "content": q.content,
                "type": q.type,
                "difficulty": q.difficulty,
                "score": question_scores[q.question_id],
            }
            for q in matched
        ],
    }

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="exam",
        prompt=f"智能组卷：{request.knowledge_points}",
        result=exam_data,
        model="mock-ai",
        tokens_used=800
    )
    db.add(generation)
    db.commit()

    return {"exam": exam_data, "generation_id": generation.generation_id}


@router.post("/generate-analysis")
async def generate_analysis(
    request: AIGenerateAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 生成题目解析"""
    question = db.query(Question).filter(Question.question_id == request.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    analysis_text = (
        f"【解题思路】\n本题主要考查：{', '.join(question.knowledge_points or ['基础知识'])}\n\n"
        f"【正确答案】{question.answer}\n\n"
        f"【详细解析】{question.analysis or '通过分析题目条件，结合相关知识点，可得出答案。'}\n\n"
        f"【常见误区】注意区分容易混淆的概念，仔细审题。"
    )

    result = {
        "question_id": request.question_id,
        "analysis": analysis_text,
        "key_points": question.knowledge_points or [],
        "difficulty": question.difficulty,
    }

    # 更新题目的解析（如果原来没有）
    if not question.analysis:
        question.analysis = analysis_text

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="analysis",
        prompt=f"生成解析：{request.question_id}",
        result=result,
        model="mock-ai",
        tokens_used=300
    )
    db.add(generation)
    db.commit()

    return result
