from fastapi import APIRouter, Depends, HTTPException
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy import cast, String as SqlString, or_
from datetime import datetime, timedelta
import json

from ..database import get_db
from ..models import AIGeneration, AIConversation, Question, WrongQuestion, User
from ..schemas import (
    AIGenerateQuestionsRequest, AIChatRequest, AIAnalysisRequest,
    AIGenerateExamRequest, AIGenerateAnalysisRequest
)
from ..auth import get_current_user
from ..ai_service import get_user_ai_client, parse_ai_questions

router = APIRouter(prefix="/ai", tags=["AI 功能"])


# ==================== Fallback Mock（未配置 API Key 时使用） ====================

def _mock_generate_question(kp: str, type_: str, difficulty: str, idx: int):
    if type_ == "single_choice":
        return {
            "type": "single_choice",
            "content": f"【{difficulty}】关于「{kp}」的单选题 {idx+1}：以下哪项描述正确？",
            "options": [f"关于{kp}的说法A", f"关于{kp}的说法B", f"关于{kp}的说法C", f"关于{kp}的说法D"],
            "answer": "A",
            "analysis": f"本题考查 {kp} 的核心概念。",
            "knowledge_points": [kp],
            "difficulty": difficulty,
        }
    return {
        "type": type_,
        "content": f"【{difficulty}】请简述 {kp} 的主要内容。",
        "answer": f"{kp} 的核心概念...",
        "analysis": f"回答本题需要掌握 {kp}。",
        "knowledge_points": [kp],
        "difficulty": difficulty,
    }


# ==================== API 端点 ====================

@router.post("/generate-questions")
async def generate_questions(
    request: AIGenerateQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 生成题目 - 使用真实 AI API"""
    if request.count <= 0 or request.count > 50:
        raise HTTPException(status_code=400, detail="题目数量应在 1-50 之间")

    kp = request.knowledge_point or request.topic or "通用"
    client = get_user_ai_client(db, current_user.user_id)
    generated = []
    model_used = "mock-ai"
    tokens_used = 0

    if client:
        # 使用真实 AI
        type_desc = {
            "single_choice": "单选题（4个选项，答案为A/B/C/D）",
            "multiple_choice": "多选题（4个选项，答案用逗号分隔如'A,C'）",
            "fill_blank": "填空题（多个空用|分隔答案）",
            "text": "简答题",
            "code": "编程题"
        }.get(request.type, "单选题")

        prompt = f"""你是一位专业的出题老师。请生成 {request.count} 道关于「{kp}」的 {type_desc}，难度为 {request.difficulty}。

要求：
1. 严格返回 JSON 数组格式（不要加任何解释文字）
2. 每道题包含字段：content（题目内容）、options（选项数组，仅选择题）、answer（答案）、analysis（解析）
3. 题目质量要高，考查真实的知识点

示例格式（返回一个JSON数组）：
[
  {{"content": "题目内容", "options": ["A. xxx", "B. xxx", "C. xxx", "D. xxx"], "answer": "A", "analysis": "解析"}}
]

请直接返回 JSON 数组，共 {request.count} 道题。"""

        try:
            result = await client.chat(
                messages=[
                    {"role": "system", "content": "你是专业教育出题助手，严格按JSON格式返回。"},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.8,
                max_tokens=3000,
                response_format='json' if request.count <= 10 else None
            )
            model_used = client.model
            tokens_used = result['tokens']
            parsed = parse_ai_questions(result['content'])
            for item in parsed[:request.count]:
                generated.append({
                    "type": request.type,
                    "content": item.get("content", ""),
                    "options": item.get("options") if request.type in ("single_choice", "multiple_choice") else None,
                    "answer": str(item.get("answer", "")),
                    "analysis": item.get("analysis", ""),
                    "knowledge_points": [kp],
                    "difficulty": request.difficulty,
                })
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"AI 服务调用失败：{str(e)}")

    if not generated:
        # 未配置 AI 或调用失败，使用 Mock 保底
        generated = [
            _mock_generate_question(kp, request.type, request.difficulty, i)
            for i in range(request.count)
        ]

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
        prompt=f"生成 {request.count} 道 {kp} 题目",
        result=generated,
        model=model_used,
        tokens_used=tokens_used
    )
    db.add(generation)
    db.commit()
    db.refresh(generation)

    return {
        "questions": generated,
        "generation_id": generation.generation_id,
        "saved_ids": saved_ids,
        "model": model_used,
        "is_real_ai": bool(client),
    }


@router.post("/chat")
async def ai_chat(
    request: AIChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 学习助手对话 - 使用真实 AI API"""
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

    client = get_user_ai_client(db, current_user.user_id)
    reply = ""
    model_used = "mock-ai"

    if client:
        # 构造上下文（最多保留最近 10 轮对话）
        chat_messages = [
            {"role": "system", "content": "你是一位耐心专业的学习助手，擅长解答各类学科问题，回答要简洁清晰、有条理，使用 Markdown 格式让内容更易读。"}
        ]
        for m in messages[-20:]:
            chat_messages.append({"role": m["role"], "content": m["content"]})

        try:
            result = await client.chat(
                messages=chat_messages,
                temperature=0.7,
                max_tokens=1500
            )
            reply = result['content']
            model_used = client.model
        except Exception as e:
            reply = f"AI 服务调用失败：{str(e)}\n\n请检查【设置 → AI 配置】中的 API Key 和模型设置。"
    else:
        reply = f"⚠️ 尚未配置 AI 服务。请前往【设置 → AI 配置】添加你的 API Key（支持 OpenAI、DeepSeek、Kimi、智谱、通义千问等）。\n\n关于「{request.message}」，建议你：\n1. 理解基本概念\n2. 多做相关练习\n3. 遇到问题及时求助"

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

    # 搜索相关题目推荐
    import re

    related_questions = []
    search_text = request.message.lower()
    # 提取关键词（移除常见疑问词）
    stop_words = ['如何', '怎么', '什么', '为什么', '怎样', '怎么用', '哪个', '哪些', '哪里', '多少', '的', '了', '是', '在', '有', '和', '就', '不', '都', '而', '及', '与', '着', '或', '一个']
    keywords = [w for w in re.split(r'[，。？、；：""''（）【】\s]+', search_text) if w and w not in stop_words and len(w) > 1]

    if keywords:
        filters = []
        for kw in keywords[:5]:
            filters.append(Question.knowledge_points.cast(SqlString).like(f'%{kw}%'))
            filters.append(Question.content.like(f'%{kw}%'))
            filters.append(Question.tags.cast(SqlString).like(f'%{kw}%'))
        
        related = db.query(Question).filter(or_(*filters)).limit(5).all()
        related_questions = [
            {
                "question_id": q.question_id,
                "content": q.content[:120] + ('...' if len(q.content) > 120 else ''),
                "type": q.type,
                "difficulty": q.difficulty
            }
            for q in related
        ]

    # 如果没有找到相关题目，返回热门或随机题目
    if not related_questions:
        random_questions = db.query(Question).order_by(Question.created_at.desc()).limit(3).all()
        related_questions = [
            {
                "question_id": q.question_id,
                "content": q.content[:120] + ('...' if len(q.content) > 120 else ''),
                "type": q.type,
                "difficulty": q.difficulty
            }
            for q in random_questions
        ]

    return {
        "conversation_id": conversation.conversation_id,
        "reply": reply,
        "model": model_used,
        "is_real_ai": bool(client),
        "created_at": datetime.utcnow().isoformat(),
        "related_questions": related_questions,
    }


@router.get("/conversations")
async def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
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
    """AI 错题诊断 - 使用真实 AI"""
    user_id = current_user.user_id
    wrong_questions = db.query(WrongQuestion).filter(
        WrongQuestion.user_id == user_id
    ).all()

    if not wrong_questions:
        return {"analysis": None, "message": "暂无错题数据，请先参加考试"}

    qids = [w.question_id for w in wrong_questions]
    questions = db.query(Question).filter(Question.question_id.in_(qids)).all()

    kp_wrong_count = {}
    difficulty_count = {"easy": 0, "medium": 0, "hard": 0}
    for q in questions:
        if q.knowledge_points:
            for kp in q.knowledge_points:
                kp_wrong_count[kp] = kp_wrong_count.get(kp, 0) + 1
        difficulty_count[q.difficulty] = difficulty_count.get(q.difficulty, 0) + 1

    weak_points = sorted(kp_wrong_count.items(), key=lambda x: -x[1])[:5]

    # AI 生成个性化诊断建议
    client = get_user_ai_client(db, user_id)
    ai_diagnosis = ""
    suggestions = []
    error_types = {"knowledge_gap": 0, "careless": 0, "misunderstanding": 0, "insufficient_practice": 0}
    error_type_details = []

    if client:
        try:
            wrong_summary = "\n".join([
                f"[{i+1}] {q.content[:80]}... 学生答: {w.user_answer or '未答'}，正确: {q.answer}"
                for i, (q, w) in enumerate(list(zip(questions, wrong_questions))[:10])
            ])
            prompt = f"""你是学习诊断专家。以下是学生的错题数据：

薄弱知识点排行：{', '.join([f'{k}({v}次)' for k, v in weak_points])}
难度分布：简单 {difficulty_count.get('easy',0)}，中等 {difficulty_count.get('medium',0)}，困难 {difficulty_count.get('hard',0)}
错题总数：{len(wrong_questions)}

部分错题示例：
{wrong_summary}

请以严格的 JSON 格式返回诊断结果：
{{
  "diagnosis": "整体学习问题分析（80字左右）",
  "error_type_analysis": {{
    "knowledge_gap": 数量(知识缺失-完全不会),
    "careless": 数量(粗心-会但答错),
    "misunderstanding": 数量(理解错误-概念混淆),
    "insufficient_practice": 数量(练习不足-会但不熟练)
  }},
  "error_type_details": [
    {{"question_index": 1, "type": "knowledge_gap", "reason": "简短原因说明"}},
    ...
  ],
  "suggestions": ["建议1", "建议2", "建议3", "建议4"],
  "priority_topics": ["优先学习的知识点1", "知识点2"]
}}

只返回 JSON，不要任何其他文字。"""

            result = await client.chat(
                messages=[
                    {"role": "system", "content": "你是学习诊断专家，严格按JSON格式返回。"},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.5,
                max_tokens=1200,
                response_format='json'
            )
            try:
                ai_result = json.loads(result['content'])
                ai_diagnosis = ai_result.get("diagnosis", "")
                ai_error_types = ai_result.get("error_type_analysis", {})
                for key in error_types:
                    error_types[key] = ai_error_types.get(key, 0)
                error_type_details = ai_result.get("error_type_details", [])
                suggestions = ai_result.get("suggestions", [])
                priority_topics = ai_result.get("priority_topics", [])
            except json.JSONDecodeError:
                # 兜底：把原文赋给 diagnosis
                ai_diagnosis = result['content']
                priority_topics = [k for k, _ in weak_points[:3]]
        except Exception as e:
            ai_diagnosis = f"AI 诊断失败：{str(e)}"
            priority_topics = [k for k, _ in weak_points[:3]]
    else:
        priority_topics = [k for k, _ in weak_points[:3]]

    if not ai_diagnosis:
        suggestions = suggestions or [
            f"重点复习 {weak_points[0][0]}" if weak_points else "继续保持",
            "建议每天回顾错题本 10-15 分钟",
            "针对薄弱知识点进行专项练习",
        ]

    # 从历史生成记录中查询进度对比
    from sqlalchemy import desc
    previous_analyses = db.query(AIGeneration).filter(
        AIGeneration.user_id == user_id,
        AIGeneration.type == "analysis"
    ).order_by(desc(AIGeneration.created_at)).limit(5).all()

    progress_trend = []
    for pa in previous_analyses:
        if pa.result and isinstance(pa.result, dict):
            progress_trend.append({
                "date": pa.created_at.isoformat() if pa.created_at else None,
                "total_wrong": pa.result.get("total_wrong", 0),
                "weak_count": len(pa.result.get("weak_points", [])),
            })

    analysis = {
        "total_wrong": len(wrong_questions),
        "weak_points": [{"name": k, "count": v} for k, v in weak_points],
        "difficulty_distribution": difficulty_count,
        "error_type_distribution": error_types,
        "error_type_details": error_type_details,
        "ai_diagnosis": ai_diagnosis,
        "suggestions": suggestions,
        "recommended_topics": priority_topics,
        "progress_trend": progress_trend,
    }

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="analysis",
        prompt="分析错题数据",
        result=analysis,
        model=client.model if client else "mock-ai",
        tokens_used=500
    )
    db.add(generation)
    db.commit()

    return {"analysis": analysis, "generation_id": generation.generation_id, "is_real_ai": bool(client)}


@router.post("/generate-exam")
async def generate_exam(
    request: AIGenerateExamRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """AI 智能组卷 - 使用真实 AI 生成试卷"""
    if not request.knowledge_points:
        raise HTTPException(status_code=400, detail="请至少指定一个知识点")

    kps = request.knowledge_points
    client = get_user_ai_client(db, current_user.user_id)
    model_used = "mock-ai"
    exam_data = None

    if client:
        # 计算难度比例（用户可指定，默认 3:5:2）
        difficulty_dist = request.difficulty_distribution or {"easy": 0.3, "medium": 0.5, "hard": 0.2}
        # 规范化：总和为 1
        dist_sum = sum(difficulty_dist.values()) or 1.0
        difficulty_dist = {k: v / dist_sum for k, v in difficulty_dist.items()}
        target_counts = {
            k: max(1, round(v * request.question_count)) if v > 0 else 0
            for k, v in difficulty_dist.items()
        }
        # 修正总数
        total_target = sum(target_counts.values())
        if total_target != request.question_count:
            diff = request.question_count - total_target
            # 补/减到 medium
            target_counts["medium"] = max(0, target_counts.get("medium", 0) + diff)

        # 使用真实 AI 生成试卷结构
        prompt = f"""你是一位资深出题专家。请根据以下要求生成一份试卷：

知识点范围：{', '.join(kps)}
题目数量：{request.question_count} 道
试卷总分数：{request.total_score} 分
考试时长：{request.duration} 分钟
难度分布：简单 {target_counts.get('easy', 0)} 道 / 中等 {target_counts.get('medium', 0)} 道 / 困难 {target_counts.get('hard', 0)} 道

请从现有题库知识点出发，设计试卷的整体结构。返回 JSON 格式：
{{
  "title": "试卷标题",
  "description": "试卷描述（涵盖的知识点说明）",
  "sections": [
    {{"type": "single_choice", "difficulty": "easy", "count": 题目数, "score_per": 每题分数}},
    {{"type": "multiple_choice", "difficulty": "medium", "count": 题目数, "score_per": 每题分数}},
    {{"type": "fill_blank", "difficulty": "medium", "count": 题目数, "score_per": 每题分数}},
    {{"type": "text", "difficulty": "hard", "count": 题目数, "score_per": 每题分数}}
  ]
}}

要求：
1. 题目总数严格等于 {request.question_count}
2. 严格遵守难度分布要求
3. 各题型分数合理分配（困难题分数高于简单题），总分严格等于 {request.total_score}
4. 试卷标题有意义，反映知识点范围
5. 只返回 JSON，不要任何解释文字"""

        try:
            result = await client.chat(
                messages=[
                    {"role": "system", "content": "你是专业出题专家，严格按JSON格式返回。"},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=1500,
                response_format='json'
            )
            model_used = client.model
            sections = json.loads(result['content'])
            title = sections.get("title", f"AI 智能组卷 - {', '.join(kps[:3])}")

            # 根据 AI 生成的试卷结构从数据库选题（严格按题型+难度）
            all_selected = []
            question_scores = {}
            used_ids = set()

            def _kp_filter(query):
                if not kps:
                    return query
                # 多知识点 OR
                filters = [cast(Question.knowledge_points, SqlString).contains(f'"{kp}"') for kp in kps]
                return query.filter(or_(*filters))

            for section in sections.get("sections", []):
                q_type = section.get("type", "single_choice")
                section_difficulty = section.get("difficulty")
                count = section.get("count", 0)
                score_per = section.get("score_per", 5)

                q_query = db.query(Question).filter(Question.type == q_type)
                if section_difficulty:
                    q_query = q_query.filter(Question.difficulty == section_difficulty)
                q_query = _kp_filter(q_query)
                candidates = q_query.filter(~Question.question_id.in_(used_ids or [""])).all()

                # 如果匹配不足，放宽难度限制
                if len(candidates) < count and section_difficulty:
                    q_query = db.query(Question).filter(Question.type == q_type)
                    candidates = _kp_filter(q_query).filter(~Question.question_id.in_(used_ids or [""])).all()

                # 若仍不足，放宽题型限制
                if len(candidates) < count:
                    q_query = _kp_filter(db.query(Question)).filter(~Question.question_id.in_(used_ids or [""]))
                    candidates = q_query.all()

                selected = candidates[:count]
                for q in selected:
                    question_scores[str(q.question_id)] = score_per
                    used_ids.add(q.question_id)
                all_selected.extend(selected)

            # 如果还是不够，补充其他题目
            while len(all_selected) < request.question_count:
                extra = db.query(Question).filter(
                    ~Question.question_id.in_(list(used_ids) or [""])
                ).first()
                if not extra:
                    break
                question_scores[str(extra.question_id)] = request.total_score // max(request.question_count, 1)
                used_ids.add(extra.question_id)
                all_selected.append(extra)

            # 难度实际分布统计
            actual_dist = {"easy": 0, "medium": 0, "hard": 0}
            for q in all_selected:
                if q.difficulty in actual_dist:
                    actual_dist[q.difficulty] += 1

            description = sections.get("description", f"涵盖知识点：{', '.join(kps)}") + \
                f"（难度分布：简单 {actual_dist['easy']} / 中等 {actual_dist['medium']} / 困难 {actual_dist['hard']}）"
            exam_data = {
                "title": title,
                "description": description,
                "duration": request.duration,
                "total_score": request.total_score,
                "question_ids": [q.question_id for q in all_selected],
                "question_scores": question_scores,
                "difficulty_distribution": actual_dist,
                "target_distribution": target_counts,
                "questions": [
                    {
                        "question_id": q.question_id,
                        "content": q.content,
                        "type": q.type,
                        "difficulty": q.difficulty,
                        "score": question_scores.get(str(q.question_id), 5),
                    }
                    for q in all_selected
                ],
            }

            # 重复检测：检查与用户近期试卷的题目重复率
            if exam_data and exam_data.get("question_ids"):
                from ..models import Exam, ExamQuestion
                recent_exams = db.query(Exam).filter(
                    Exam.created_by == current_user.user_id,
                    Exam.created_at >= datetime.utcnow() - timedelta(days=30)
                ).all()
                recent_question_ids = set()
                for e in recent_exams:
                    eqs = db.query(ExamQuestion).filter(ExamQuestion.exam_id == e.exam_id).all()
                    for eq in eqs:
                        recent_question_ids.add(eq.question_id)
                
                if recent_question_ids:
                    current_ids = set(exam_data["question_ids"])
                    duplicate_ids = current_ids & recent_question_ids
                    duplicate_rate = len(duplicate_ids) / len(current_ids) if current_ids else 0
                    
                    # 如果重复率超过 30%，尝试替换重复题目
                    if duplicate_rate > 0.3:
                        from ..models import Question
                        # 获取不重复的题目替换
                        all_questions = db.query(Question).filter(
                            ~Question.question_id.in_(recent_question_ids - current_ids)
                        ).all()
                        available_replacements = [q for q in all_questions if q.question_id not in recent_question_ids]
                        
                        for dup_id in list(duplicate_ids)[:int(len(duplicate_ids) * 0.5)]:
                            if available_replacements:
                                replacement = available_replacements.pop(0)
                                idx = exam_data["question_ids"].index(dup_id)
                                old_score = exam_data["question_scores"].get(str(dup_id), 5)
                                exam_data["question_ids"][idx] = replacement.question_id
                                exam_data["question_scores"][str(replacement.question_id)] = old_score
                                del exam_data["question_scores"][str(dup_id)]
                                # 更新 questions 列表
                                for i, q in enumerate(exam_data["questions"]):
                                    if q["question_id"] == dup_id:
                                        exam_data["questions"][i] = {
                                            "question_id": replacement.question_id,
                                            "content": replacement.content,
                                            "type": replacement.type,
                                            "difficulty": replacement.difficulty,
                                            "score": old_score,
                                        }
                                        break
                        
                        # 更新 description 提示
                        exam_data["description"] += f"（已替换 {len(duplicate_ids)} 道与近期试卷重复的题目）"
        except Exception as e:
            # AI 调用失败，降级到常规选题
            pass

    # 降级方案：按知识点筛选
    if not exam_data:
        query = db.query(Question)
        filters = [
            cast(Question.knowledge_points, SqlString).contains(f'"{kp}"')
            for kp in kps
        ]
        query = query.filter(or_(*filters))
        matched = query.all()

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
        remainder = request.total_score - per_score * len(matched)
        if remainder > 0 and matched:
            question_scores[matched[0].question_id] += remainder

        exam_data = {
            "title": request.title or f"AI 智能组卷 - {', '.join(kps[:3])}",
            "description": f"涵盖知识点：{', '.join(kps)}",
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
        prompt=f"智能组卷：{kps}",
        result=exam_data,
        model=model_used,
        tokens_used=len(str(exam_data))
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
    """AI 生成题目解析 - 使用真实 AI"""
    question = db.query(Question).filter(Question.question_id == request.question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    client = get_user_ai_client(db, current_user.user_id)
    analysis_text = ""
    model_used = "mock-ai"

    if client:
        prompt = f"""请为以下题目生成详细的解题解析：

题目：{question.content}
{f"选项：{question.options}" if question.options else ""}
正确答案：{question.answer}

请从以下角度分析：
1. 【解题思路】
2. 【关键知识点】
3. 【解题步骤】
4. 【常见误区】

使用 Markdown 格式，简洁清晰。"""
        try:
            result = await client.chat(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5,
                max_tokens=1000
            )
            analysis_text = result['content']
            model_used = client.model
        except Exception as e:
            analysis_text = f"AI 解析失败：{str(e)}"

    if not analysis_text:
        analysis_text = (
            f"【解题思路】\n本题主要考查：{', '.join(question.knowledge_points or ['基础知识'])}\n\n"
            f"【正确答案】{question.answer}\n\n"
            f"【详细解析】{question.analysis or '通过分析题目条件，结合相关知识点，可得出答案。'}"
        )

    result = {
        "question_id": request.question_id,
        "analysis": analysis_text,
        "key_points": question.knowledge_points or [],
        "difficulty": question.difficulty,
    }

    if not question.analysis:
        question.analysis = analysis_text

    generation = AIGeneration(
        user_id=current_user.user_id,
        type="analysis",
        prompt=f"生成解析：{request.question_id}",
        result=result,
        model=model_used,
        tokens_used=300
    )
    db.add(generation)
    db.commit()

    return {
        "analysis": analysis,
        "generation_id": generation_id,
        "needs_review": True,
        "review_status": "pending"
    }


@router.post("/review-analysis/{generation_id}")
async def review_ai_analysis(
    generation_id: str,
    action: str,  # "approve" or "reject"
    feedback: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """教师审核 AI 生成的解析"""
    from ..auth import require_role
    require_role(current_user, "admin", "teacher")
    
    generation = db.query(AIGeneration).filter(
        AIGeneration.generation_id == generation_id
    ).first()
    if not generation:
        raise HTTPException(status_code=404, detail="生成记录不存在")
    
    # 审核通过 - 将 analysis 写入 question
    if action == "approve" and generation.result:
        from ..models import Question
        question_id = generation.result.get("question_id")
        if question_id:
            question = db.query(Question).filter(Question.question_id == question_id).first()
            if question:
                analysis_text = generation.result.get("analysis", {})
                if isinstance(analysis_text, dict):
                    analysis_text = analysis_text.get("content", str(analysis_text))
                question.analysis = str(analysis_text)
                db.commit()
    
    # 记录审核状态
    generation.model = f"{generation.model}_reviewed_by_{current_user.user_id}_{action}"
    generation.prompt = generation.prompt + f"\n[审核: {action}]"
    if feedback:
        generation.prompt += f"\n[反馈: {feedback}]"
    db.commit()
    
    return {
        "generation_id": generation_id,
        "action": action,
        "message": "审核通过" if action == "approve" else "已拒绝",
        "question_updated": action == "approve"
    }
