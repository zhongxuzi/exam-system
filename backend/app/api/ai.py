from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import json

from ..database import get_db
from ..models import AIGeneration, AIConversation, Question, WrongQuestion, User
from ..schemas import AIGenerateQuestionsRequest, AIChatRequest, AIAnalysisRequest, AIGenerateExamRequest
from ..auth import get_current_user
from ..config import settings

router = APIRouter(prefix="/ai", tags=["AI 功能"])

@router.post("/generate-questions")
async def generate_questions(
    request: AIGenerateQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 模拟 AI 生成题目（实际应调用 OpenAI API）
    mock_questions = []
    for i in range(request.count):
        if request.type == "single_choice":
            question = {
                "content": f"关于{request.knowledge_point}的问题 {i+1}",
                "options": ["选项A", "选项B", "选项C", "选项D"],
                "answer": "A",
                "analysis": f"这是关于{request.knowledge_point}的解析"
            }
        elif request.type == "multiple_choice":
            question = {
                "content": f"关于{request.knowledge_point}的多选题 {i+1}",
                "options": ["选项A", "选项B", "选项C", "选项D"],
                "answer": "A,B",
                "analysis": f"这是关于{request.knowledge_point}的解析"
            }
        else:
            question = {
                "content": f"关于{request.knowledge_point}的问答题 {i+1}",
                "answer": f"这是{request.knowledge_point}的答案",
                "analysis": f"这是关于{request.knowledge_point}的解析"
            }
        mock_questions.append(question)

    # 记录生成日志
    generation = AIGeneration(
        user_id=current_user.user_id,
        type="question",
        prompt=f"生成{request.count}道{request.knowledge_point}的{request.difficulty}难度{request.type}题目",
        result=mock_questions,
        model="gpt-4",
        tokens_used=1000
    )
    db.add(generation)
    db.commit()

    return {"questions": mock_questions, "generation_id": generation.generation_id}

@router.post("/chat")
async def ai_chat(
    request: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # 获取或创建对话历史
    messages = []
    conversation_id = request.conversation_id

    if conversation_id:
        conversation = db.query(AIConversation).filter(
            AIConversation.conversation_id == conversation_id
        ).first()
        if conversation:
            messages = conversation.messages or []
    else:
        conversation_id = None

    # 添加用户消息
    messages.append({"role": "user", "content": request.message})

    # 模拟 AI 响应（实际应调用 OpenAI API）
    ai_response = f"这是对您问题的回复：{request.message}。作为 AI 学习助手，我会尽力帮助您解答学习问题。"

    messages.append({"role": "assistant", "content": ai_response})

    # 保存对话历史
    if conversation_id:
        conversation.messages = messages
        db.commit()
    else:
        conversation = AIConversation(
            user_id=current_user.user_id,
            messages=messages
        )
        db.add(conversation)
        db.commit()
        conversation_id = conversation.conversation_id

    return {
        "conversation_id": conversation_id,
        "reply": ai_response,
        "related_questions": []
    }

@router.post("/analyze-wrong-questions")
async def analyze_wrong_questions(
    request: AIAnalysisRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = request.user_id or current_user.user_id

    # 获取用户错题
    wrong_questions = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == user_id
    ).all()

    if not wrong_questions:
        return {"analysis": None, "message": "没有错题数据"}

    # 模拟分析结果（实际应调用 OpenAI API）
    analysis = {
        "total_wrong": len(wrong_questions),
        "weak_points": ["数学函数", "英语语法", "物理力学"],
        "suggestions": [
            "建议加强函数相关题目的练习",
            "复习英语语法基础知识",
            "多做物理力学的计算题"
        ],
        "recommended_topics": ["二次函数", "定语从句", "牛顿运动定律"]
    }

    # 记录分析日志
    generation = AIGeneration(
        user_id=current_user.user_id,
        type="analysis",
        prompt="分析错题数据",
        result=analysis,
        model="gpt-4",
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
    # 模拟 AI 组卷（实际应调用 OpenAI API + 从题库选题）
    questions = db.query(Question).filter(
        Question.knowledge_points.contains(request.knowledge_points)
    ).limit(request.question_count).all()

    if len(questions) < request.question_count:
        # 补充随机题目
        all_questions = db.query(Question).limit(request.question_count).all()
        questions = all_questions

    exam_data = {
        "title": f"AI 智能组卷 - {', '.join(request.knowledge_points[:3])}",
        "description": f"涵盖知识点：{', '.join(request.knowledge_points)}",
        "questions": [
            {
                "question_id": q.question_id,
                "content": q.content,
                "type": q.type,
                "score": request.total_score // len(questions)
            }
            for q in questions
        ],
        "total_score": request.total_score,
        "difficulty_distribution": request.difficulty_distribution or {
            "easy": 0.3,
            "medium": 0.5,
            "hard": 0.2
        }
    }

    # 记录生成日志
    generation = AIGeneration(
        user_id=current_user.user_id,
        type="exam",
        prompt=f"智能组卷：{request.knowledge_points}",
        result=exam_data,
        model="gpt-4",
        tokens_used=800
    )
    db.add(generation)
    db.commit()

    return {"exam": exam_data, "generation_id": generation.generation_id}

@router.post("/generate-analysis")
async def generate_analysis(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    # 模拟生成解析（实际应调用 OpenAI API）
    analysis = {
        "question_id": question_id,
        "content": question.content,
        "answer": question.answer,
        "analysis": f"这是对题目的详细解析：{question.content}。正确答案是 {question.answer}。",
        "key_points": ["知识点1", "知识点2"],
        "common_mistakes": ["常见错误1", "常见错误2"],
        "related_topics": ["相关主题1", "相关主题2"]
    }

    # 记录生成日志
    generation = AIGeneration(
        user_id=current_user.user_id,
        type="question",
        prompt=f"生成题目解析：{question_id}",
        result=analysis,
        model="gpt-4",
        tokens_used=300
    )
    db.add(generation)
    db.commit()

    return {"analysis": analysis, "generation_id": generation.generation_id}