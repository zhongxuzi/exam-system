from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_, cast, String as SqlString, func
from typing import List, Optional
import random
from uuid import uuid4
from pydantic import BaseModel, Field

from ..database import get_db
from ..models import Question, User
from ..schemas import QuestionCreate, QuestionResponse
from ..auth import get_current_user, require_role

router = APIRouter(prefix="/questions", tags=["题库"])


class BatchDeleteRequest(BaseModel):
    question_ids: List[str]


class BatchTagRequest(BaseModel):
    question_ids: List[str]
    tags: List[str]


class ImportQuestionsRequest(BaseModel):
    questions: List[dict]


class RandomQuestionsRequest(BaseModel):
    count: int = Field(default=10, ge=1, le=50)
    difficulty: Optional[str] = None
    knowledge_point: Optional[str] = None


@router.get("/subjects", response_model=List[str])
async def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取所有科目列表"""
    question_subjects = db.query(Question.subject).filter(Question.subject.isnot(None)).distinct().all()
    return sorted(set(s[0] for s in question_subjects if s[0]))


@router.get("/", response_model=List[QuestionResponse])
async def get_questions(
    tag: Optional[str] = None,
    difficulty: Optional[str] = None,
    type: Optional[str] = None,
    subject: Optional[str] = None,
    knowledge_point: Optional[str] = None,
    keyword: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """获取题目列表，支持多种筛选"""
    query = db.query(Question)

    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    if type:
        query = query.filter(Question.type == type)
    if subject:
        query = query.filter(Question.subject == subject)
    if keyword:
        query = query.filter(Question.content.contains(keyword))
    # JSON 字段过滤：使用字符串包含，兼容 MySQL JSON
    if tag:
        query = query.filter(cast(Question.tags, SqlString).contains(f'"{tag}"'))
    if knowledge_point:
        query = query.filter(cast(Question.knowledge_points, SqlString).contains(f'"{knowledge_point}"'))

    return query.order_by(Question.created_at.desc()).offset(skip).limit(limit).all()


# 注意：/recommend 必须放在 /{question_id} 之前，否则会被路由捕获
@router.get("/recommend", response_model=List[QuestionResponse])
async def recommend_questions(
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """智能推荐题目"""
    all_questions = db.query(Question).order_by(func.random()).limit(100).all()
    if not all_questions:
        return []
    if len(all_questions) <= limit:
        return all_questions
    return random.sample(all_questions, limit)


@router.post("/", response_model=QuestionResponse)
async def create_question(
    question_data: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    question = Question(
        type=question_data.type,
        content=question_data.content,
        options=question_data.options,
        answer=question_data.answer,
        analysis=question_data.analysis,
        knowledge_points=question_data.knowledge_points,
        tags=question_data.tags,
        difficulty=question_data.difficulty,
        subject=question_data.subject,
        created_by=current_user.user_id
    )
    db.add(question)
    db.commit()
    db.refresh(question)
    return question


@router.get("/{question_id}", response_model=QuestionResponse)
async def get_question(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")
    # 增加浏览次数
    question.view_count = (question.view_count or 0) + 1
    db.commit()
    return question


@router.put("/{question_id}", response_model=QuestionResponse)
async def update_question(
    question_id: str,
    question_data: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    for field, value in question_data.dict(exclude_unset=True).items():
        setattr(question, field, value)

    db.commit()
    db.refresh(question)
    return question


@router.delete("/{question_id}")
async def delete_question(
    question_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("teacher", "admin"))
):
    question = db.query(Question).filter(Question.question_id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="题目不存在")

    db.delete(question)
    db.commit()
    return {"message": "删除成功"}


@router.post("/batch-delete")
async def batch_delete_questions(
    body: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量删除题目"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    ids = body.get("question_ids", [])
    if not ids:
        raise HTTPException(status_code=400, detail="请选择题目")
    deleted = db.query(Question).filter(Question.question_id.in_(ids)).delete()
    db.commit()
    return {"message": f"已删除 {deleted} 道题目"}


@router.post("/batch-tag")
async def batch_update_tags(
    body: BatchTagRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量修改标签"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    ids = body.question_ids
    tags = body.tags
    if not ids:
        raise HTTPException(status_code=400, detail="请选择题目")
    questions = db.query(Question).filter(Question.question_id.in_(ids)).all()
    for q in questions:
        q.tags = tags
    db.commit()
    return {"message": f"已更新 {len(questions)} 道题目标签"}


@router.post("/import")
async def import_questions(
    body: ImportQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """批量导入题目（JSON 格式）"""
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    questions_data = body.questions
    imported = 0
    for qd in questions_data:
        q = Question(
            question_id=str(uuid4()),
            type=qd.get("type", "single_choice"),
            content=qd.get("content", ""),
            options=qd.get("options", []),
            answer=qd.get("answer", ""),
            analysis=qd.get("analysis", ""),
            knowledge_points=qd.get("knowledge_points", []),
            tags=qd.get("tags", []),
            difficulty=qd.get("difficulty", "medium"),
            subject=qd.get("subject", ""),
            created_by=current_user.user_id
        )
        db.add(q)
        imported += 1
    db.commit()
    return {"message": f"成功导入 {imported} 道题目"}


@router.post("/import/excel")
async def import_questions_excel(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """从 Excel 导入题目
    
    Excel 列格式：题型 | 内容 | 选项(分号分隔) | 答案 | 解析 | 知识点(逗号分隔) | 标签 | 难度 | 科目
    """
    if current_user.role not in ['teacher', 'admin']:
        raise HTTPException(status_code=403, detail="权限不足")
    if not file:
        raise HTTPException(status_code=400, detail="请上传文件")

    try:
        from openpyxl import load_workbook
        from io import BytesIO
        content = await file.read()
        wb = load_workbook(filename=BytesIO(content), read_only=True)
        ws = wb.active
        
        imported = 0
        errors = []
        rows = list(ws.iter_rows(values_only=True))
        # 跳过表头
        for idx, row in enumerate(rows[1:], start=2):
            try:
                if not row or not row[0]:
                    continue
                q_type = str(row[0] or "single_choice").strip()
                content_text = str(row[1] or "").strip()
                if not content_text:
                    continue
                options_str = str(row[2] or "").strip()
                options = [o.strip() for o in options_str.split(";") if o.strip()] if options_str else []
                answer = str(row[3] or "").strip()
                analysis = str(row[4] or "").strip() if len(row) > 4 else ""
                kps_str = str(row[5] or "").strip() if len(row) > 5 else ""
                kps = [k.strip() for k in kps_str.split(",") if k.strip()]
                tags_str = str(row[6] or "").strip() if len(row) > 6 else ""
                tags = [t.strip() for t in tags_str.split(",") if t.strip()]
                difficulty = str(row[7] or "medium").strip() if len(row) > 7 else "medium"
                subject = str(row[8] or "").strip() if len(row) > 8 else ""
                
                q = Question(
                    question_id=str(uuid4()),
                    type=q_type,
                    content=content_text,
                    options=options,
                    answer=answer,
                    analysis=analysis,
                    knowledge_points=kps,
                    tags=tags,
                    difficulty=difficulty,
                    subject=subject,
                    created_by=current_user.user_id
                )
                db.add(q)
                imported += 1
            except Exception as e:
                errors.append(f"第 {idx} 行: {str(e)}")
        db.commit()
        return {
            "message": f"成功导入 {imported} 道题目",
            "imported": imported,
            "errors": errors[:10]
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Excel 解析失败：{str(e)}")


@router.get("/export/excel")
async def export_questions_excel(
    subject: Optional[str] = None,
    difficulty: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """导出题库为 Excel"""
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    from io import BytesIO
    from fastapi.responses import Response
    from urllib.parse import quote
    
    query = db.query(Question)
    if subject:
        query = query.filter(Question.subject == subject)
    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    questions = query.order_by(Question.created_at.desc()).all()
    
    wb = Workbook()
    ws = wb.active
    ws.title = "题库"
    
    # 表头
    headers = ["题型", "内容", "选项(分号分隔)", "答案", "解析", "知识点(逗号分隔)", "标签", "难度", "科目"]
    ws.append(headers)
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    for cell in ws[1]:
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
    
    # 数据
    for q in questions:
        options_str = ";".join(q.options or [])
        kps_str = ",".join(q.knowledge_points or [])
        tags_str = ",".join(q.tags or [])
        ws.append([
            q.type,
            q.content or "",
            options_str,
            q.answer or "",
            q.analysis or "",
            kps_str,
            tags_str,
            q.difficulty or "medium",
            q.subject or ""
        ])
    
    # 列宽
    ws.column_dimensions['A'].width = 15
    ws.column_dimensions['B'].width = 50
    ws.column_dimensions['C'].width = 40
    ws.column_dimensions['D'].width = 20
    ws.column_dimensions['E'].width = 40
    
    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = quote("题库导出.xlsx")
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"}
    )


@router.get("/export/word")
async def export_questions_word(
    subject: Optional[str] = None,
    include_answers: bool = True,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """导出题库为 Word 文档"""
    from docx import Document
    from docx.shared import Pt, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from io import BytesIO
    from fastapi.responses import Response
    from urllib.parse import quote
    
    query = db.query(Question)
    if subject:
        query = query.filter(Question.subject == subject)
    questions = query.order_by(Question.created_at.desc()).all()
    
    doc = Document()
    title = doc.add_heading('题库汇总', level=0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    doc.add_paragraph(f'共 {len(questions)} 道题目 - {subject or "全部科目"}')
    doc.add_paragraph()
    
    type_names = {
        'single_choice': '单选题',
        'multiple_choice': '多选题',
        'fill_blank': '填空题',
        'text': '问答题',
        'code': '编程题'
    }
    
    for idx, q in enumerate(questions, 1):
        # 题号+题型
        p = doc.add_paragraph()
        run = p.add_run(f"{idx}. [{type_names.get(q.type, q.type)}] ")
        run.bold = True
        p.add_run(q.content or "")
        
        # 选项
        if q.options:
            for i, opt in enumerate(q.options):
                letter = chr(65 + i)  # A, B, C, D
                doc.add_paragraph(f"    {letter}. {opt}", style='List Bullet' if False else None)
        
        # 答案+解析
        if include_answers:
            ans_p = doc.add_paragraph()
            ans_run = ans_p.add_run("【答案】")
            ans_run.bold = True
            ans_run.font.color.rgb = RGBColor(0x10, 0xB9, 0x81)  # 绿色
            ans_p.add_run(f" {q.answer or ''}")
            
            if q.analysis:
                exp_p = doc.add_paragraph()
                exp_run = exp_p.add_run("【解析】")
                exp_run.bold = True
                exp_run.font.color.rgb = RGBColor(0x66, 0x7E, 0xEA)  # 蓝紫色
                exp_p.add_run(f" {q.analysis}")
        
        doc.add_paragraph()  # 空行
    
    buf = BytesIO()
    doc.save(buf)
    buf.seek(0)
    filename = quote("题库导出.docx")
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"}
    )


@router.get("/import/template")
async def download_import_template(
    current_user: User = Depends(get_current_user)
):
    """下载导入模板 Excel"""
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    from io import BytesIO
    from fastapi.responses import Response
    from urllib.parse import quote
    
    wb = Workbook()
    ws = wb.active
    ws.title = "题目导入模板"
    
    headers = ["题型", "内容", "选项(分号分隔)", "答案", "解析", "知识点(逗号分隔)", "标签", "难度", "科目"]
    ws.append(headers)
    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    for cell in ws[1]:
        cell.font = header_font
        cell.fill = header_fill
    
    # 示例数据
    examples = [
        ["single_choice", "1+1等于几？", "0;1;2;3", "2", "基础加法运算", "数学基础,加法", "数学", "easy", "数学"],
        ["multiple_choice", "以下哪些是水果？", "苹果;白菜;香蕉;胡萝卜", "苹果,香蕉", "苹果和香蕉都是水果", "生活常识", "常识", "easy", "生活"],
        ["fill_blank", "中国的首都是_____", "", "北京", "中国的首都是北京市", "地理,常识", "地理", "easy", "地理"],
        ["text", "请简述面向对象编程的特点。", "", "封装、继承、多态", "OOP三大特性", "编程,OOP", "编程", "medium", "计算机"],
    ]
    for row in examples:
        ws.append(row)
    
    # 说明
    ws.append([])
    ws.append(["说明:"])
    ws.append(["- 题型: single_choice / multiple_choice / fill_blank / text / code"])
    ws.append(["- 难度: easy / medium / hard"])
    ws.append(["- 选项用分号(;)分隔"])
    ws.append(["- 多选题答案用逗号分隔"])
    ws.append(["- 填空题多个空用|分隔"])
    
    ws.column_dimensions['A'].width = 18
    ws.column_dimensions['B'].width = 40
    ws.column_dimensions['C'].width = 35
    
    buf = BytesIO()
    wb.save(buf)
    buf.seek(0)
    filename = quote("题目导入模板.xlsx")
    return Response(
        content=buf.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{filename}"}
    )


@router.post("/random")
async def get_random_questions(
    body: RandomQuestionsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """随机抽题"""
    count = body.count
    difficulty = body.difficulty
    knowledge_point = body.knowledge_point

    query = db.query(Question)
    if difficulty:
        query = query.filter(Question.difficulty == difficulty)
    all_questions = query.all()

    if knowledge_point:
        all_questions = [q for q in all_questions if q.knowledge_points and knowledge_point in q.knowledge_points]

    selected = random.sample(all_questions, min(count, len(all_questions)))
    return [{
        "question_id": q.question_id,
        "type": q.type,
        "content": q.content,
        "options": q.options,
        "difficulty": q.difficulty,
        "knowledge_points": q.knowledge_points
    } for q in selected]
