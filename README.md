# 在线考试题库系统

一个功能完整的智能在线考试题库系统，支持题库管理、在线考试、AI 智能辅助、学习分析等功能。

## 功能特性

### 核心功能
- **用户管理** - 注册、登录、个人资料管理，支持学生/教师/管理员角色
- **题库管理** - 题目增删改查，支持单选、多选、填空、代码题等多种题型
- **考试管理** - 创建考试、在线答题、自动评分、成绩查询
- **收藏功能** - 收藏/取消收藏题目，方便复习
- **错题本** - 自动记录错题，支持错题重练和笔记
- **学习计划** - 创建学习计划，任务管理，进度跟踪

### AI 智能功能
- **AI 学习助手** - 对话式 AI 助手，解答学习问题
- **AI 智能出题** - 根据知识点自动生成题目
- **AI 答案解析** - AI 生成详细解题思路
- **AI 错题诊断** - 分析错题原因，提供针对性建议
- **AI 智能组卷** - 根据知识点和难度自动组卷

### 进阶功能
- **学习分析** - 成绩统计、趋势图表、知识点掌握度分析
- **知识点管理** - 知识点地图、掌握度分析
- **教师批注** - 教师对学生答案的批注反馈
- **学习社区** - 讨论区、分享功能
- **开发记录** - 开发日志管理

## 技术栈

### 前端
- **React 18** - 用户界面框架
- **Vite** - 构建工具
- **Tailwind CSS** - 样式框架
- **Framer Motion** - 动画库
- **Zustand** - 状态管理
- **React Router v6** - 路由管理
- **Axios** - HTTP 客户端
- **Chart.js** - 图表库
- **React Icons** - 图标库

### 后端
- **FastAPI** - Python Web 框架
- **SQLAlchemy** - ORM 框架
- **Pydantic** - 数据验证
- **JWT** - 身份认证
- **bcrypt** - 密码加密

### 数据库
- **MySQL 8.0** - 关系型数据库
- **Redis 7** - 缓存数据库

### 部署工具
- **Docker** - 容器化部署
- **Docker Compose** - 多容器编排

## 项目结构

```
考试1/
├── frontend/                # 前端项目
│   ├── src/
│   │   ├── components/     # 公共组件
│   │   ├── pages/          # 页面组件
│   │   ├── stores/         # 状态管理
│   │   ├── services/       # API 服务
│   │   ├── App.jsx         # 路由配置
│   │   └── main.jsx        # 入口文件
│   ├── package.json
│   └── vite.config.js
├── backend/                 # 后端项目
│   ├── app/
│   │   ├── api/            # API 路由
│   │   ├── models.py       # 数据模型
│   │   ├── schemas.py      # 数据验证
│   │   ├── auth.py         # 认证工具
│   │   ├── config.py       # 配置管理
│   │   ├── database.py     # 数据库连接
│   │   └── main.py         # 应用入口
│   ├── requirements.txt
│   └── .env
├── docker-compose.yml       # Docker 编排配置
└── README.md
```

## 快速开始

### 环境要求

- **Node.js** >= 18.0.0
- **Python** >= 3.10
- **Docker** >= 20.0.0
- **Docker Compose** >= 2.0.0

### 1. 克隆项目

```bash
git clone https://github.com/zhongxuzi/exam-system.git
cd exam-system
```

### 2. 启动数据库

```bash
# 使用 Docker Compose 启动 MySQL 和 Redis
docker-compose up -d
```

MySQL 和 Redis 服务将在后台运行：
- MySQL: `localhost:3306` (用户名: root, 密码: password, 数据库: exam_db)
- Redis: `localhost:6379`

### 3. 启动后端

```bash
cd backend

# 创建虚拟环境（推荐）
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件配置数据库连接等信息

# 启动服务
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8100
```

后端服务将在 http://localhost:8100 启动
API 文档：http://localhost:8100/docs

### 4. 启动前端

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

前端应用将在 http://localhost:5273 启动

### 5. 访问应用

打开浏览器访问 http://localhost:5273，使用测试账号登录：

- 管理员：`admin@example.com` / `admin123`
- 教师：`teacher@example.com` / `teacher123`
- 学生：`student@example.com` / `student123`

## 环境变量配置

### 后端环境变量 (.env)

```env
# 数据库连接
DATABASE_URL=mysql+pymysql://root:password@localhost:3306/exam_db

# JWT 密钥（生产环境请更换）
SECRET_KEY=your-secret-key-here-change-in-production

# 允许的前端域名
ALLOWED_ORIGINS=http://localhost:5273,http://localhost:3000
```

## API 接口

### 认证接口
- `POST /auth/register` - 用户注册
- `POST /auth/login` - 用户登录
- `GET /auth/me` - 获取当前用户信息
- `PUT /auth/profile` - 更新个人资料

### 题库接口
- `GET /questions` - 获取题目列表
- `POST /questions` - 创建题目
- `GET /questions/{id}` - 获取题目详情
- `PUT /questions/{id}` - 更新题目
- `DELETE /questions/{id}` - 删除题目

### 考试接口
- `GET /exams` - 获取考试列表
- `POST /exams` - 创建考试
- `GET /exams/{id}` - 获取考试详情
- `POST /exams/{id}/submit` - 提交考试答案

### AI 接口
- `POST /ai/chat` - AI 对话
- `POST /ai/generate-questions` - AI 生成题目
- `POST /ai/generate-analysis` - AI 生成解析
- `POST /ai/analyze-wrong-questions` - AI 错题诊断
- `POST /ai/generate-exam` - AI 智能组卷

### 数据分析接口
- `GET /stats/overview` - 获取统计概览
- `GET /stats/scores` - 获取成绩统计
- `GET /stats/knowledge-points` - 获取知识点统计

### 其他接口
- `GET/POST /favorites` - 收藏管理
- `GET/POST /wrong-questions` - 错题管理
- `GET/POST /plans` - 学习计划管理
- `GET/POST /comments` - 教师批注管理
- `GET/POST /social/discussions` - 社区讨论
- `GET/POST /dev-logs` - 开发记录

完整 API 文档请访问：http://localhost:8100/docs

## 生产环境部署

### 使用 Docker 部署

```bash
# 构建并启动所有服务
docker-compose -f docker-compose.prod.yml up -d --build
```

### 手动部署

1. **前端构建**
```bash
cd frontend
npm run build
# 将 dist 目录部署到 Nginx
```

2. **后端部署**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8100 --workers 4
```

3. **Nginx 配置示例**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # 前端静态文件
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API 代理
    location /api {
        proxy_pass http://localhost:8100;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 开发说明

### 添加新页面

1. 在 `frontend/src/pages/` 创建新页面组件
2. 在 `App.jsx` 添加路由配置
3. 在 `Layout.jsx` 添加导航菜单

### 添加新 API

1. 在 `backend/app/api/` 创建新的路由文件
2. 在 `backend/app/main.py` 注册路由
3. 在 `backend/app/schemas.py` 添加数据验证模型

## 常见问题

### Q: 数据库连接失败
A: 请确保 MySQL 服务已启动，并检查 `.env` 文件中的数据库配置。

### Q: 前端无法访问后端 API
A: 请确保后端服务已启动，并检查 `vite.config.js` 中的代理配置。

### Q: Docker 启动失败
A: 请确保 Docker Desktop 已启动，并且端口 3306 和 6379 未被占用。

### Q: 测试账号无法登录
A: 请确保已运行种子数据初始化脚本：`cd backend && python init_seed.py`

## 许可证

MIT License

## 联系方式

如有问题或建议，请提交 Issue 或联系项目维护者。
