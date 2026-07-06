"""PDF 导出工具 - 使用 reportlab 生成标准 PDF 文件"""
import io
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm, cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import os

# 尝试注册中文字体
_font_registered = False
def _register_font():
    global _font_registered
    if _font_registered:
        return
    # 尝试常见中文字体路径
    font_paths = [
        'C:/Windows/Fonts/msyh.ttc',  # 微软雅黑
        'C:/Windows/Fonts/simsun.ttc',  # 宋体
        '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',  # Linux
    ]
    for fp in font_paths:
        if os.path.exists(fp):
            try:
                pdfmetrics.registerFont(TTFont('Chinese', fp))
                _font_registered = True
                return
            except:
                pass

_register_font()

FONT_NAME = 'Chinese' if _font_registered else 'Helvetica'

def _get_styles():
    """获取样式"""
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(
        name='ChineseTitle',
        fontName=FONT_NAME,
        fontSize=18,
        leading=24,
        alignment=1,
        spaceAfter=12
    ))
    styles.add(ParagraphStyle(
        name='ChineseHeading',
        fontName=FONT_NAME,
        fontSize=12,
        leading=16,
        spaceBefore=8,
        spaceAfter=4
    ))
    styles.add(ParagraphStyle(
        name='ChineseBody',
        fontName=FONT_NAME,
        fontSize=10,
        leading=14,
        spaceAfter=4
    ))
    styles.add(ParagraphStyle(
        name='ChineseSmall',
        fontName=FONT_NAME,
        fontSize=8,
        leading=10,
        textColor=colors.gray
    ))
    return styles


def generate_exam_pdf(exam_data: dict, questions: list, include_answers: bool = False) -> bytes:
    """
    生成考试试卷 PDF
    exam_data: {title, description, duration, total_score}
    questions: [{content, type, options, answer, analysis, knowledge_points}]
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, 
                          leftMargin=2*cm, rightMargin=2*cm,
                          topMargin=2*cm, bottomMargin=2*cm)
    styles = _get_styles()
    story = []

    # 标题
    story.append(Paragraph(exam_data.get('title', '考试试卷'), styles['ChineseTitle']))
    story.append(Spacer(1, 6))

    # 考试信息
    info_text = f"时长：{exam_data.get('duration', 60)} 分钟 | 总分：{exam_data.get('total_score', 100)} 分"
    story.append(Paragraph(info_text, styles['ChineseSmall']))
    if exam_data.get('description'):
        story.append(Paragraph(exam_data['description'], styles['ChineseSmall']))
    story.append(Spacer(1, 12))

    # 题目列表
    type_names = {
        'single_choice': '单选题',
        'multiple_choice': '多选题',
        'fill_blank': '填空题',
        'text': '主观题',
        'code': '编程题'
    }

    for idx, q in enumerate(questions, 1):
        qtype = type_names.get(q.get('type', ''), '未知')
        # 题目标题
        header = f"{idx}. [{qtype}] {q.get('content', '')}"
        story.append(Paragraph(header, styles['ChineseHeading']))

        # 选项（选择题）
        if q.get('options') and q.get('type') in ('single_choice', 'multiple_choice'):
            for opt in q['options']:
                story.append(Paragraph(f"    {opt}", styles['ChineseBody']))

        # 填空题提示
        if q.get('type') == 'fill_blank':
            story.append(Paragraph("    答案：________________", styles['ChineseBody']))

        # 答案和解析（可选）
        if include_answers:
            story.append(Paragraph(f"【答案】{q.get('answer', '')}", styles['ChineseBody']))
            if q.get('analysis'):
                story.append(Paragraph(f"【解析】{q['analysis']}", styles['ChineseBody']))

        story.append(Spacer(1, 8))

    doc.build(story)
    return buffer.getvalue()


def generate_wrong_questions_pdf(user_name: str, wrong_questions: list) -> bytes:
    """
    生成错题本 PDF
    wrong_questions: [{content, type, user_answer, correct_answer, notes, exam_title}]
    """
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                          leftMargin=2*cm, rightMargin=2*cm,
                          topMargin=2*cm, bottomMargin=2*cm)
    styles = _get_styles()
    story = []

    # 标题
    story.append(Paragraph(f'{user_name} 的错题本', styles['ChineseTitle']))
    story.append(Spacer(1, 6))
    story.append(Paragraph(f'共 {len(wrong_questions)} 道错题', styles['ChineseSmall']))
    story.append(Spacer(1, 12))

    type_names = {
        'single_choice': '单选题',
        'multiple_choice': '多选题',
        'fill_blank': '填空题',
        'text': '主观题',
        'code': '编程题'
    }

    for idx, wq in enumerate(wrong_questions, 1):
        qtype = type_names.get(wq.get('type', ''), '未知')
        header = f"{idx}. [{qtype}] {wq.get('content', '')}"
        story.append(Paragraph(header, styles['ChineseHeading']))

        if wq.get('user_answer'):
            story.append(Paragraph(f"你的答案：{wq['user_answer']}", styles['ChineseBody']))
        if wq.get('correct_answer'):
            story.append(Paragraph(f"正确答案：{wq['correct_answer']}", styles['ChineseBody']))
        if wq.get('notes'):
            story.append(Paragraph(f"笔记：{wq['notes']}", styles['ChineseBody']))
        if wq.get('exam_title'):
            story.append(Paragraph(f"来源考试：{wq['exam_title']}", styles['ChineseSmall']))

        story.append(Spacer(1, 8))

    doc.build(story)
    return buffer.getvalue()


def generate_dev_logs_pdf(logs: list) -> bytes:
    """生成开发记录 PDF"""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4,
                          leftMargin=2*cm, rightMargin=2*cm,
                          topMargin=2*cm, bottomMargin=2*cm)
    styles = _get_styles()
    story = []

    story.append(Paragraph('开发记录报告', styles['ChineseTitle']))
    story.append(Spacer(1, 6))
    story.append(Paragraph(f'共 {len(logs)} 条记录', styles['ChineseSmall']))
    story.append(Spacer(1, 12))

    for idx, log in enumerate(logs, 1):
        header = f"{idx}. [{log.get('type', 'manual')}] {log.get('title', '')}"
        story.append(Paragraph(header, styles['ChineseHeading']))
        if log.get('content'):
            story.append(Paragraph(log['content'], styles['ChineseBody']))
        story.append(Paragraph(f"时间：{log.get('created_at', '')}", styles['ChineseSmall']))
        story.append(Spacer(1, 6))

    doc.build(story)
    return buffer.getvalue()
