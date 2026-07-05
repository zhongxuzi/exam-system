"""种子数据初始化脚本 - 首次启动时创建示例数据"""
from sqlalchemy.orm import Session
from datetime import datetime, timedelta

from .models import User, Question, Exam, StudyPlan, DevLog
from .auth import get_password_hash


def init_seed_data(db: Session):
    """初始化种子数据（幂等）"""
    # 检查是否已有数据
    if db.query(User).count() > 0:
        return

    # 1. 创建管理员和示例用户
    admin = User(
        name="系统管理员",
        email="admin@example.com",
        password_hash=get_password_hash("admin123"),
        role="admin",
        bio="系统管理员账号"
    )
    teacher = User(
        name="张老师",
        email="teacher@example.com",
        password_hash=get_password_hash("teacher123"),
        role="teacher",
        class_name="计算机科学",
        bio="资深教师"
    )
    student = User(
        name="李同学",
        email="student@example.com",
        password_hash=get_password_hash("student123"),
        role="student",
        class_name="计算机1班",
        grade="大二",
        bio="努力学习中"
    )
    db.add_all([admin, teacher, student])
    db.flush()

    # 2. 创建示例题目
    questions_data = [
        {
            "type": "single_choice",
            "content": "以下哪个是 Python 的关键字？",
            "options": ["variable", "def", "func", "method"],
            "answer": "B",
            "analysis": "def 是 Python 中用于定义函数的关键字。",
            "knowledge_points": ["Python基础", "函数"],
            "tags": ["Python", "基础"],
            "difficulty": "easy",
            "subject": "编程",
        },
        {
            "type": "single_choice",
            "content": "HTTP 状态码 404 表示什么？",
            "options": ["服务器错误", "请求成功", "资源未找到", "权限不足"],
            "answer": "C",
            "analysis": "404 表示服务器找不到请求的资源。",
            "knowledge_points": ["HTTP协议", "网络基础"],
            "tags": ["网络", "Web"],
            "difficulty": "easy",
            "subject": "计算机网络",
        },
        {
            "type": "multiple_choice",
            "content": "以下哪些是 JavaScript 的数据类型？",
            "options": ["Number", "String", "Boolean", "Character"],
            "answer": "A,B,C",
            "analysis": "JavaScript 的基本数据类型包括 Number、String、Boolean，没有 Character 类型。",
            "knowledge_points": ["JavaScript", "数据类型"],
            "tags": ["JavaScript", "前端"],
            "difficulty": "medium",
            "subject": "编程",
        },
        {
            "type": "single_choice",
            "content": "关系型数据库中，主键的作用是？",
            "options": ["加密数据", "唯一标识记录", "存储图片", "记录时间"],
            "answer": "B",
            "analysis": "主键用于唯一标识表中的每一条记录，不能为空且必须唯一。",
            "knowledge_points": ["数据库", "SQL"],
            "tags": ["数据库"],
            "difficulty": "easy",
            "subject": "数据库",
        },
        {
            "type": "single_choice",
            "content": "以下哪个排序算法的平均时间复杂度是 O(n log n)？",
            "options": ["冒泡排序", "快速排序", "选择排序", "插入排序"],
            "answer": "B",
            "analysis": "快速排序的平均时间复杂度为 O(n log n)，最坏情况为 O(n²)。",
            "knowledge_points": ["算法", "排序"],
            "tags": ["算法", "数据结构"],
            "difficulty": "medium",
            "subject": "算法",
        },
        {
            "type": "text",
            "content": "请简述什么是 RESTful API？",
            "answer": "RESTful API 是一种基于 HTTP 协议的 API 设计风格，使用不同的 HTTP 方法(GET、POST、PUT、DELETE)对资源进行操作，具有无状态、可缓存、统一接口等特点。",
            "analysis": "RESTful API 强调资源导向、使用标准 HTTP 方法、无状态通信。",
            "knowledge_points": ["Web开发", "API设计"],
            "tags": ["Web", "API"],
            "difficulty": "medium",
            "subject": "Web开发",
        },
        {
            "type": "single_choice",
            "content": "React 中用于管理组件状态的 Hook 是？",
            "options": ["useEffect", "useState", "useContext", "useMemo"],
            "answer": "B",
            "analysis": "useState 是 React 中用于在函数组件中管理状态的 Hook。",
            "knowledge_points": ["React", "Hooks"],
            "tags": ["React", "前端"],
            "difficulty": "easy",
            "subject": "编程",
        },
        {
            "type": "multiple_choice",
            "content": "以下哪些属于操作系统的进程调度算法？",
            "options": ["FCFS", "SJF", "RR", "DFS"],
            "answer": "A,B,C",
            "analysis": "FCFS(先来先服务)、SJF(短作业优先)、RR(时间片轮转)都是常见的进程调度算法。DFS 是图的深度优先搜索。",
            "knowledge_points": ["操作系统", "进程调度"],
            "tags": ["操作系统"],
            "difficulty": "hard",
            "subject": "操作系统",
        },
        {
            "type": "single_choice",
            "content": "以下关于概率的说法，正确的是？",
            "options": ["概率可以为负数", "概率的取值范围是 0 到 1", "必然事件的概率为 0", "不可能事件的概率为 1"],
            "answer": "B",
            "analysis": "概率的取值范围在 0 到 1 之间，0 表示不可能事件，1 表示必然事件。",
            "knowledge_points": ["概率论", "数学基础"],
            "tags": ["数学", "概率论"],
            "difficulty": "easy",
            "subject": "数学",
        },
        {
            "type": "single_choice",
            "content": "TCP 三次握手中，第三次握手的作用是？",
            "options": ["建立连接", "确认服务器的接收能力", "确认客户端的接收能力", "关闭连接"],
            "answer": "C",
            "analysis": "第三次握手是客户端向服务器确认自己收到了服务器的 SYN-ACK，同时确认自己的接收能力正常。",
            "knowledge_points": ["网络协议", "TCP"],
            "tags": ["网络"],
            "difficulty": "hard",
            "subject": "计算机网络",
        },
    ]

    questions = []
    for q_data in questions_data:
        q = Question(created_by=teacher.user_id, **q_data)
        db.add(q)
        questions.append(q)
    db.flush()

    # 3. 创建示例考试
    exam_questions = questions[:5]
    exam = Exam(
        title="计算机基础综合测试",
        subject="计算机基础",
        description="涵盖 Python、网络、数据库等基础知识",
        duration=60,
        total_score=100,
        question_ids=[q.question_id for q in exam_questions],
        question_scores={q.question_id: 20 for q in exam_questions},
        status="published",
        start_time=datetime.utcnow(),
        end_time=datetime.utcnow() + timedelta(days=30),
        created_by=teacher.user_id
    )
    db.add(exam)

    exam2 = Exam(
        title="前端开发能力评估",
        subject="编程",
        description="React、JavaScript 相关题目",
        duration=45,
        total_score=100,
        question_ids=[q.question_id for q in questions[2:7:2]] if len(questions) >= 7 else [q.question_id for q in questions[:3]],
        question_scores={q.question_id: 33 for q in (questions[2:7:2] if len(questions) >= 7 else questions[:3])},
        status="published",
        start_time=datetime.utcnow(),
        end_time=datetime.utcnow() + timedelta(days=30),
        created_by=teacher.user_id
    )
    db.add(exam2)

    # 第二场考试：模拟考试
    exam3_questions = questions[5:10]
    exam3 = Exam(
        title="模拟考试 - 综合能力测试",
        subject="综合",
        description="综合考查编程、网络、操作系统、数学等多学科知识",
        duration=90,
        total_score=100,
        question_ids=[q.question_id for q in exam3_questions],
        question_scores={q.question_id: 20 for q in exam3_questions},
        status="published",
        start_time=datetime.utcnow(),
        end_time=datetime.utcnow() + timedelta(days=60),
        created_by=teacher.user_id
    )
    db.add(exam3)

    # 4. 创建示例学习计划
    plan = StudyPlan(
        user_id=student.user_id,
        title="Python 学习计划",
        description="30 天掌握 Python 基础",
        tasks=[
            {"id": 1, "name": "学习变量和数据类型", "completed": True},
            {"id": 2, "name": "掌握函数定义和调用", "completed": True},
            {"id": 3, "name": "理解面向对象编程", "completed": False},
            {"id": 4, "name": "文件操作和异常处理", "completed": False},
            {"id": 5, "name": "完成综合项目实战", "completed": False},
        ],
        schedule="daily",
        progress=40,
        start_date=datetime.utcnow(),
        end_date=datetime.utcnow() + timedelta(days=30)
    )
    db.add(plan)

    # 补充学习计划：前端开发学习
    plan2 = StudyPlan(
        user_id=student.user_id,
        title="前端开发学习计划",
        description="系统学习 React 和现代前端技术栈",
        tasks=[
            {"id": 1, "name": "掌握 HTML/CSS 基础", "completed": True},
            {"id": 2, "name": "学习 JavaScript 核心概念", "completed": False},
            {"id": 3, "name": "入门 React 框架", "completed": False},
            {"id": 4, "name": "学习状态管理方案", "completed": False},
            {"id": 5, "name": "完成一个完整前端项目", "completed": False},
        ],
        schedule="daily",
        progress=20,
        start_date=datetime.utcnow(),
        end_date=datetime.utcnow() + timedelta(days=45)
    )
    db.add(plan2)

    # 5. 开发记录
    dev_log = DevLog(
        user_id=admin.user_id,
        module="init",
        commit_id="initial",
        files=["backend/*", "frontend/*"],
        description="系统初始化：完成核心功能模块开发"
    )
    db.add(dev_log)

    dev_log2 = DevLog(
        user_id=admin.user_id,
        module="exam",
        commit_id="a1b2c3d",
        files=["backend/app/api/exams.py", "frontend/src/pages/ExamList.jsx"],
        description="完善考试模块：新增模拟考试、优化考试列表展示"
    )
    db.add(dev_log2)

    db.commit()
