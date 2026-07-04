from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
import json
import os
import re

from ..database import get_db
from ..models import AIGeneration, AIConversation, Question, WrongQuestion, User
from ..schemas import AIGenerateQuestionsRequest, AIChatRequest, AIAnalysisRequest, AIGenerateExamRequest
from ..auth import get_current_user

router = APIRouter(prefix="/ai", tags=["AI 功能"])

LLM_BASE_URL = os.environ.get("MCAI_LLM_BASE_URL", "")
LLM_API_KEY = os.environ.get("MCAI_LLM_API_KEY", "")
LLM_MODEL = os.environ.get("MCAI_LLM_MODEL", "gpt-4")

_llm_client = None


def get_llm_client():
    global _llm_client
    if _llm_client is None and LLM_API_KEY and LLM_BASE_URL:
        from openai import OpenAI
        _llm_client = OpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY)
    return _llm_client


def call_llm(messages: list, temperature: float = 0.7) -> str:
    client = get_llm_client()
    if client is None:
        return None
    try:
        response = client.chat.completions.create(
            model=LLM_MODEL,
            messages=messages,
            temperature=temperature
        )
        return response.choices[0].message.content
    except Exception:
        return None


def parse_json_response(text: str):
    json_match = re.search(r'\[[\s\S]*\]', text)
    if json_match:
        try:
            return json.loads(json_match.group())
        except json.JSONDecodeError:
            pass
    json_match = re.search(r'\{[\s\S]*\}', text)
    if json_match:
        try:
            return json.loads(json_match.group())
        except json.JSONDecodeError:
            pass
    return None


def get_mock_questions(request: AIGenerateQuestionsRequest):
    questions = []
    for i in range(request.count):
        if request.type == "single_choice":
            questions.append({
                "content": f"关于{request.knowledge_point}的问题 {i+1}",
                "options": ["选项A", "选项B", "选项C", "选项D"],
                "answer": "A",
                "analysis": f"这是关于{request.knowledge_point}的解析"
            })
        elif request.type == "multiple_choice":
            questions.append({
                "content": f"关于{request.knowledge_point}的多选题 {i+1}",
                "options": ["选项A", "选项B", "选项C", "选项D"],
                "answer": "A,B",
                "analysis": f"这是关于{request.knowledge_point}的解析"
            })
        else:
            questions.append({
                "content": f"关于{request.knowledge_point}的问答题 {i+1}",
                "answer": f"这是{request.knowledge_point}的答案",
                "analysis": f"这是关于{request.knowledge_point}的解析"
            })
    return questions


@router.post("/generate-questions")
async def generate_questions(
    request: AIGenerateQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    prompt = f"""请生成 {request.count} 道关于"{request.knowledge_point}"的 {request.difficulty} 难度 {request.type} 题目。

要求：
1. 题目内容准确、清晰
2. 选项合理（如果是选择题）
3. 答案正确
4. 包含解析

请以 JSON 数组格式返回，格式如下：
[
  {{
    "content": "题目内容",
    "options": ["A. 选项1", "B. 选项2", "C. 选项3", "D. 选项4"],
    "answer": "A",
    "analysis": "解析内容"
  }}
]"""

    questions = None
    llm_response = call_llm(
        [{"role": "user", "content": prompt}],
        temperature=0.7
    )
    if llm_response:
        questions = parse_json_response(llm_response)

    if questions is None:
        questions = get_mock_questions(request)
    else:
        for q in questions:
            if not isinstance(q, dict):
                continue
            if "content" not in q:
                continue
            if "options" not in q:
                q["options"] = None

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="question",
        prompt=f"生成{request.count}道{request.knowledge_point}的{request.difficulty}难度{request.type}题目",
        result=questions,
        model=LLM_MODEL,
        tokens_used=1000
    )
    db.add(generation)
    db.commit()

    return {"questions": questions, "generation_id": generation.generation_id}


@router.post("/chat")
async def ai_chat(
    request: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    messages = []
    conversation_id = request.conversation_id

    if conversation_id:
        conversation = db.query(AIConversation).filter(
            AIConversation.conversation_id == conversation_id
        ).first()
        if conversation:
            saved_messages = conversation.messages or []
            if isinstance(saved_messages, list):
                messages = [
                    {"role": m.get("role", "user"), "content": m.get("content", "")}
                    for m in saved_messages if isinstance(m, dict)
                ]
    else:
        conversation_id = None

    messages.append({"role": "user", "content": request.message})

    system_prompt = """你是一个专业的学习助手，帮助学生解答学习问题。

你的职责：
1. 解答学生的学习疑问
2. 提供详细的解题思路
3. 推荐相关的知识点和练习题
4. 给予学习建议和鼓励

请用友好、耐心的语气回答问题。"""

    api_messages = [{"role": "system", "content": system_prompt}] + messages
    ai_response = call_llm(api_messages, temperature=0.7)

    if ai_response is None:
        ai_response = f"这是对您问题的回复：{request.message}。作为 AI 学习助手，我会尽力帮助您解答学习问题。"

    messages.append({"role": "assistant", "content": ai_response})

    if conversation_id:
        conversation.messages = messages
        db.commit()
        conversation_id = conversation.conversation_id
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

    wrong_questions = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == user_id
    ).all()

    if not wrong_questions:
        return {"analysis": None, "message": "没有错题数据"}

    wrong_data = []
    for wq in wrong_questions[:20]:
        q = db.query(Question).filter(Question.question_id == wq.question_id).first()
        wrong_data.append({
            "user_answer": wq.user_answer,
            "correct_answer": wq.correct_answer,
            "question": q.content[:200] if q else ""
        })

    prompt = f"""请分析以下错题数据，找出学生的学习薄弱点：

错题数量：{len(wrong_questions)}
错题详情：{json.dumps(wrong_data, ensure_ascii=False)}

请以 JSON 格式返回分析结果，包含以下字段：
{{
    "total_wrong": 错题总数,
    "weak_points": ["薄弱知识点列表"],
    "suggestions": ["个性化学习建议列表"],
    "recommended_topics": ["推荐练习主题列表"]
}}"""

    analysis = None
    llm_response = call_llm(
        [{"role": "user", "content": prompt}],
        temperature=0.3
    )
    if llm_response:
        analysis = parse_json_response(llm_response)

    if analysis is None or not isinstance(analysis, dict):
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

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="analysis",
        prompt="分析错题数据",
        result=analysis,
        model=LLM_MODEL,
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
    questions = db.query(Question).limit(request.question_count).all()

    if len(questions) < request.question_count:
        all_questions = db.query(Question).limit(request.question_count).all()
        questions = all_questions

    if not questions:
        raise HTTPException(status_code=400, detail="题库中没有足够的题目")

    exam_data = {
        "title": f"AI 智能组卷 - {', '.join(request.knowledge_points[:3])}",
        "description": f"涵盖知识点：{', '.join(request.knowledge_points)}",
        "questions": [
            {
                "question_id": q.question_id,
                "content": q.content,
                "type": q.type,
                "score": max(1, request.total_score // len(questions))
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

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="exam",
        prompt=f"智能组卷：{request.knowledge_points}",
        result=exam_data,
        model=LLM_MODEL,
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

    prompt = f"""请为以下题目生成详细的解析和答案：

题目内容：{question.content}
题目类型：{question.type}
{'选项：' + json.dumps(question.options, ensure_ascii=False) if question.options else ''}
正确答案：{question.answer}

请以 JSON 格式返回，包含以下字段：
{{
    "question_id": "{question_id}",
    "content": "题目内容",
    "answer": "正确答案",
    "analysis": "详细解析",
    "key_points": ["关键知识点"],
    "common_mistakes": ["常见错误"],
    "related_topics": ["相关主题"]
}}"""

    analysis = None
    llm_response = call_llm(
        [{"role": "user", "content": prompt}],
        temperature=0.5
    )
    if llm_response:
        analysis = parse_json_response(llm_response)

    if analysis is None or not isinstance(analysis, dict):
        analysis = {
            "question_id": question_id,
            "content": question.content,
            "answer": question.answer,
            "analysis": f"这是对题目的详细解析：{question.content}。正确答案是 {question.answer}。",
            "key_points": ["知识点1", "知识点2"],
            "common_mistakes": ["常见错误1", "常见错误2"],
            "related_topics": ["相关主题1", "相关主题2"]
        }

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="question",
        prompt=f"生成题目解析：{question_id}",
        result=analysis,
        model=LLM_MODEL,
        tokens_used=300
    )
    db.add(generation)
    db.commit()

    return {"analysis": analysis, "generation_id": generation.generation_id}
