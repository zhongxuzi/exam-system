# 🎓 智慧题库 · 在线考试系统

<div align="center">

**一个功能完整、UI 精美的智能在线考试题库系统**

支持真实 AI 接入 · 多角色权限 · 题库/考试/错题/社区/AI 助手一站式

[功能特性](#-功能特性) · [技术栈](#-技术栈) · [快速开始](#-快速开始) · [截图预览](#-截图预览)

</div>

---

## ✨ 功能特性

### 🎯 核心业务模块

| 模块 | 说明 |
|------|------|
| **用户管理** | 注册/登录/JWT 认证/RBAC 权限（学生/教师/管理员/开发者）/24 小时 Token + 自动刷新 |
| **题库管理** | 单选/多选/**填空题**/主观题/编程题，5 种题型，支持批量导入、标签、难度、科目分类 |
| **考试中心** | 创建/发布/归档、定时/练习/模拟模式、随机抽题、防作弊乱序、自动+手动评分 |
| **收藏 & 错题本** | 一键收藏、自动记录错题、错题重练、笔记、错题分析 |
| **学习计划** | 计划创建、日历视图、任务进度、提醒设置 |
| **知识点图谱** | 掌握度统计、知识点关联、薄弱点智能推荐 |

### 🤖 真实 AI 智能功能 ⭐

支持用户自定义 API Key，接入多种 AI 服务商：

| 服务商 | 支持模型 | 特点 |
|--------|---------|------|
| **DeepSeek** | deepseek-chat, deepseek-coder | 便宜好用 ⭐推荐 |
| **OpenAI** | gpt-4o, gpt-4o-mini, gpt-3.5-turbo | 官方原生 |
| **月之暗面 Kimi** | moonshot-v1-8k/32k/128k | 长上下文 |
| **智谱 GLM** | glm-4-flash/plus/air | 有免费额度 |
| **通义千问** | qwen-turbo/plus/max | 阿里云 |
| **自定义** | 任何 OpenAI 兼容 API | 完全兼容 |

**AI 功能列表**：
- 💬 **AI 学习助手** - 真实对话 AI，支持上下文记忆
- ✍️ **AI 智能出题** - 根据知识点生成高质量题目
- 🔍 **AI 错题诊断** - 个性化诊断报告 + 改进建议
- 📖 **AI 解析生成** - 详细解题思路和步骤
- 📝 **AI 智能组卷** - 根据知识点自动组卷

### 📊 数据分析

- 学习概览（Redis 缓存加速）
- 成绩趋势图表 · 难度分布 · 知识点掌握度
- 全班排名 · 个人学习报告
- PDF 导出（试卷、错题本、开发记录）

### 💬 社区互动 ⭐

- **精美讨论区**：渐变头部、多彩头像、相对时间、热门标签
- 讨论/回复/点赞 · 热门/最新排序
- 教师批注 + 未读通知
- 分享功能（链接生成）
- 实时 WebSocket 通知

## 🎨 UI 设计亮点

- **暗色渐变侧边栏** - 从 Slate 到 Indigo 的深色渐变，分组导航
- **毛玻璃卡片** - `backdrop-blur` + 半透明白色
- **现代登录页** - 暗色渐变 + 光晕装饰 + 毛玻璃卡片
- **流畅动画** - Framer Motion 页面切换、staggered 入场
- **响应式设计** - 完美适配桌面/平板/移动端
- **Noto Sans SC 字体** - 优雅的中文显示

## 🛠 技术栈

### 后端
- **FastAPI** - 现代 Python Web 框架
- **SQLAlchemy** - ORM 数据库操作
- **SQLite / MySQL** - 数据库（可切换）
- **JWT** - Token 认证
- **httpx** - 异步 HTTP 客户端（AI API 调用）
- **ReportLab** - PDF 生成
- **Redis** - 缓存（可选）
- **WebSocket** - 实时通信

### 前端
- **React 18** - UI 框架
- **Vite** - 极速构建工具
- **Tailwind CSS** - 原子化 CSS
- **Framer Motion** - 流畅动画
- **Zustand** - 状态管理
- **React Router** - 路由
- **Axios** - HTTP 客户端
- **React Icons** - 图标库

## 🚀 快速开始

### 环境要求
- Python 3.9+
- Node.js 18+
- Git

### 1. 克隆项目

```bash
git clone https://github.com/zhongxuzi/exam-system.git
cd exam-system
```

### 2. 启动后端

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8100
```

后端运行在 `http://localhost:8100`，API 文档：`http://localhost:8100/docs`

### 3. 启动前端

```bash
cd frontend
npm install
npm run dev
```

前端运行在 `http://localhost:5273`

### 4. 默认账号

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@example.com | admin123 |
| 教师 | teacher@example.com | teacher123 |
| 学生 | student@example.com | student123 |

### 5. 配置 AI 服务（推荐）

1. 登录后进入 **智能 → AI 配置**
2. 点击 **添加配置**
3. 选择服务商（推荐 DeepSeek）
4. 填入你的 API Key
5. 测试连接 → 设为默认
6. 现在 AI 助手、AI 出题、错题诊断全部使用真实 AI！

**申请 API Key**：
- [DeepSeek](https://platform.deepseek.com/api_keys) - 便宜好用 ⭐
- [月之暗面](https://platform.moonshot.cn/console/api-keys)
- [智谱 GLM](https://open.bigmodel.cn/usercenter/apikeys) - 有免费额度
- [通义千问](https://dashscope.console.aliyun.com/apiKey)
- [OpenAI](https://platform.openai.com/api-keys)

## 📁 项目结构

```
考试1/
├── backend/                    # 后端 (FastAPI)
│   ├── app/
│   │   ├── api/               # API 路由
│   │   │   ├── auth.py        # 认证
│   │   │   ├── questions.py   # 题库
│   │   │   ├── exams.py       # 考试
│   │   │   ├── ai.py          # AI 功能
│   │   │   ├── ai_config.py   # AI 配置管理 ⭐
│   │   │   ├── export.py      # PDF 导出
│   │   │   └── ...
│   │   ├── models.py          # 数据模型
│   │   ├── schemas.py         # Pydantic 模式
│   │   ├── ai_service.py      # AI 客户端 ⭐
│   │   ├── pdf_export.py      # PDF 生成
│   │   ├── auth.py            # JWT 认证
│   │   └── main.py            # 入口
│   ├── requirements.txt
│   └── exam_db.sqlite         # 数据库
├── frontend/                   # 前端 (React + Vite)
│   ├── src/
│   │   ├── pages/             # 页面组件（19 个）
│   │   │   ├── Login.jsx      # 登录页
│   │   │   ├── Dashboard.jsx  # 仪表盘
│   │   │   ├── AIConfig.jsx   # AI 配置 ⭐
│   │   │   ├── Social.jsx     # 社区 ⭐
│   │   │   └── ...
│   │   ├── components/        # 通用组件
│   │   ├── stores/            # Zustand 状态
│   │   ├── services/          # API 客户端
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## 📈 项目状态

| 类别 | 数量 | 状态 |
|------|------|------|
| 后端 API 路由文件 | 15 个 | ✅ 完成 |
| API 端点总数 | 70+ | ✅ 全部连通 |
| 前端页面 | 19 个 | ✅ 全面 UI 改造 |
| 数据库模型 | 14 个 | ✅ 完成 |
| AI 服务商支持 | 6 个 | ✅ 真实接入 |
| 题型支持 | 5 种 | ✅ 全部实现 |

## 🎯 已实现的功能对照

| 需求项 | 状态 |
|--------|------|
| 用户管理 + RBAC | ✅ 完成 |
| 题库管理（5 种题型） | ✅ 完成 |
| 考试管理 + 防作弊 | ✅ 完成 |
| 收藏 + 错题本 | ✅ 完成 |
| 学习计划 + 提醒 | ✅ 完成 |
| 知识点图谱 + 推荐 | ✅ 完成 |
| 社交讨论 + 分享 | ✅ 完成 |
| 教师批注 + 通知 | ✅ 完成 |
| 数据分析 + 报告 | ✅ 完成 |
| PDF 导出 | ✅ 完成（ReportLab）|
| **真实 AI 接入** | ✅ **完成（6 个服务商）** |
| **AI 用户自定义配置** | ✅ **完成** |
| WebSocket 实时通信 | ✅ 完成 |
| 现代化 UI | ✅ 完成（毛玻璃 + 渐变）|

## 📝 更新日志

### v2.0 (2025-10)
- ✨ 接入真实 AI API（6 个服务商）
- ✨ 用户自定义 AI 配置管理
- 🎨 全面 UI 改造（19 个页面）
- 🎨 社区页面全新设计
- ✨ 填空题题型支持
- ✨ PDF 导出（试卷/错题/开发记录）
- ✨ Token 24 小时 + 自动刷新
- 🐛 修复多处 API 路由冲突

### v1.0
- 基础功能框架搭建

## 📄 License

MIT

## 🙏 致谢

感谢所有开源项目的贡献者。

---

<div align="center">

**如果这个项目对你有帮助，请给一个 ⭐ Star！**

Made with ❤️ · Powered by FastAPI + React

</div>
