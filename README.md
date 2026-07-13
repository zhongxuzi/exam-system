# 🎓 智慧题库 · 在线考试系统

<div align="center">

![Hero](https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Modern%20online%20exam%20system%20dashboard%20UI%20design%2C%20clean%20minimalist%20interface%2C%20purple%20and%20blue%20gradient%20theme%2C%20statistics%20charts%2C%20AI%20assistant%20chat%20window%2C%20question%20bank%20cards%2C%20professional%20education%20platform%2C%20high%20detail%2C%204k&image_size=landscape_16_9)

**一个功能完整、生产级部署的智能在线考试题库系统**

支持真实 AI 接入 · 多角色 RBAC 权限 · 5 种题型 · 考试/社区/AI 一站式

[功能特性](#-功能特性) · [技术栈](#-技术栈) · [快速开始](#-快速开始) · [生产部署](#-生产部署) · [架构文档](docs/ARCHITECTURE.md) · [项目结构](#-项目结构) · [界面预览](#-界面预览)

</div>

---

## 📸 界面预览

> 以下为系统主要功能模块的界面示意图。实际部署后可替换为真实截图。

<table>
  <tr>
    <td width="50%">
      <b>📊 学习仪表盘</b><br/>
      <img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Learning%20dashboard%20UI%20mockup%20with%20line%20charts%20and%20progress%20bars%2C%20student%20statistics%2C%20knowledge%20mastery%20heatmap%2C%20purple%20accent%20color%2C%20modern%20web%20app%20design%2C%20clean%20layout&image_size=landscape_4_3" alt="Dashboard" />
    </td>
    <td width="50%">
      <b>🤖 AI 学习助手</b><br/>
      <img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=AI%20chat%20assistant%20interface%2C%20conversation%20bubbles%2C%20student%20asking%20math%20question%2C%20AI%20responding%20with%20detailed%20explanation%2C%20related%20questions%20sidebar%2C%20modern%20chatbot%20UI%20design&image_size=landscape_4_3" alt="AI Assistant" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <b>📝 智能考试界面</b><br/>
      <img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Online%20exam%20taking%20interface%2C%20timer%20on%20top%20right%2C%20multiple%20choice%20questions%2C%20question%20navigation%20panel%2C%20submit%20button%2C%20clean%20academic%20UI%20design%2C%20blue%20theme&image_size=landscape_4_3" alt="Exam" />
    </td>
    <td width="50%">
      <b>📚 题库管理</b><br/>
      <img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Question%20bank%20management%20UI%2C%20list%20of%20questions%20with%20tags%20and%20difficulty%20badges%2C%20filter%20sidebar%2C%20import%20export%20buttons%2C%20teacher%20dashboard%2C%20professional%20design&image_size=landscape_4_3" alt="Question Bank" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <b>❌ 错题本 & AI 诊断</b><br/>
      <img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Wrong%20questions%20review%20interface%2C%20mistake%20analysis%20cards%20with%20AI%20diagnosis%20report%2C%20error%20type%20classification%20chart%2C%20study%20recommendation%20panel%2C%20red%20and%20orange%20accents&image_size=landscape_4_3" alt="Wrong Questions" />
    </td>
    <td width="50%">
      <b>👥 学习社区</b><br/>
      <img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=Student%20community%20forum%20UI%2C%20discussion%20posts%20cards%2C%20real-time%20notifications%20badge%2C%20user%20avatars%2C%20like%20and%20reply%20buttons%2C%20purple%20gradient%20header%2C%20modern%20social%20platform%20design&image_size=landscape_4_3" alt="Community" />
    </td>
  </tr>
</table>

### 🏗️ 系统架构

```mermaid
graph TB
    subgraph 客户端
        Web[Web 前端<br/>React 18 + Vite]
        PWA[Service Worker<br/>离线缓存]
    end

    subgraph Nginx反向代理
        NG[Nginx<br/>HTTPS + Gzip + CSP]
    end

    subgraph 应用层
        API[FastAPI<br/>Gunicorn 4 workers]
        WS[WebSocket<br/>实时同步]
    end

    subgraph 数据层
        MySQL[(MySQL 8.0<br/>持久化)]
        Redis[(Redis<br/>缓存 + 限流)]
    end

    subgraph AI服务
        DeepSeek[DeepSeek]
        OpenAI[OpenAI]
        Kimi[Moonshot Kimi]
        GLM[智谱 GLM]
    end

    Web --> NG
    PWA -.离线降级.-> Web
    NG --> API
    NG -.WS 升级.-> WS
    API --> MySQL
    API --> Redis
    API --> DeepSeek
    API --> OpenAI
    API --> Kimi
    API --> GLM
    WS --> Redis

    style Web fill:#4f46e5,color:#fff
    style API fill:#059669,color:#fff
    style MySQL fill:#0891b2,color:#fff
    style Redis fill:#dc2626,color:#fff
```

### 🔐 模块依赖 DAG（无循环导入）

```mermaid
graph BT
    L0[L0 叶子层<br/>config · schemas · websocket_manager<br/>rate_limit · email_utils · pdf_export]
    L1[L1 基础设施<br/>database · cache · crypto]
    L2[L2 数据模型<br/>models · migrations]
    L3[L3 领域服务<br/>auth · ai_service · seed]
    L4[L4 业务 API<br/>15 个 api/*.py 模块]
    L5[L5 入口<br/>main.py]

    L1 --> L0
    L2 --> L1
    L3 --> L2
    L4 --> L3
    L5 --> L4

    style L0 fill:#e0e7ff
    style L1 fill:#c7d2fe
    style L2 fill:#a5b4fc
    style L3 fill:#818cf8
    style L4 fill:#6366f1,color:#fff
    style L5 fill:#4f46e5,color:#fff
```

---

## ✨ 功能特性

### 🎯 核心业务模块

| 模块 | 说明 |
|------|------|
| **用户管理** | 注册/登录/双 Token 认证（access_token 内存 + refresh_token HttpOnly Cookie）/RBAC 权限（学生/教师/管理员/开发者） |
| **题库管理** | 单选/多选/填空题/主观题/编程题，支持批量导入、标签、难度、科目分类、搜索筛选 |
| **考试中心** | 创建/发布/归档、定时/练习/模拟模式、随机抽题防作弊、自动+手动评分 |
| **收藏 & 错题本** | 一键收藏、自动记录错题、错题重练 + 笔记 + 错题分析统计 |
| **学习计划** | 计划创建、日历视图、任务进度、提醒设置 |
| **知识点图谱** | 掌握度统计、知识点关联图、薄弱点智能推荐练习 |

### 🤖 真实 AI 智能功能 ⭐

支持用户自定义 API Key，接入 6 种 AI 服务商：

| 服务商 | 支持模型 | 特点 |
|--------|---------|------|
| **DeepSeek** | deepseek-chat, deepseek-coder | 便宜好用 ⭐推荐 |
| **OpenAI** | gpt-4o, gpt-4o-mini, gpt-3.5-turbo | 官方原生 |
| **月之暗面 Kimi** | moonshot-v1-8k/32k/128k | 长上下文 |
| **智谱 GLM** | glm-4-flash/plus/air | 有免费额度 |
| **通义千问** | qwen-turbo/plus/max | 阿里云 |
| **自定义** | 任何 OpenAI 兼容 API | 完全兼容 |

**AI 功能**：
- 💬 **AI 学习助手** - 真实对话 AI，20 轮上下文记忆
- ✍️ **AI 智能出题** - 根据知识点生成高质量题目（5 种题型）
- 🔍 **AI 错题诊断** - 个性化诊断报告 + 改进建议
- 📖 **AI 解析生成** - 详细解题思路和步骤
- 📝 **AI 智能组卷** - 根据知识点自动组卷

### 📊 数据分析与导出

- 学习概览（Redis 缓存加速）
- 成绩趋势图表 · 难度分布 · 知识点掌握度
- 全班排名 · 个人学习报告
- PDF 导出（试卷含答案、错题本、开发记录）

### 💬 社区互动 ⭐

- **精美讨论区**：渐变头部、多彩头像、相对时间、热门标签
- 讨论/回复/点赞 · 热门/最新排序
- 教师批注 + 未读通知
- 分享链接生成
- 实时 WebSocket 通知

### 🛡️ 生产级安全

- **API Key 加密存储** - Fernet（AES-256）加密，密钥从 SECRET_KEY 派生
- **HttpOnly Cookie** - Refresh Token 仅通过 HttpOnly Cookie 传输，防 XSS
- **双 Token 机制** - access_token 15分钟内存 + refresh_token 7天 Cookie
- **401 自动刷新** - 前端拦截器自动续期，多请求并发排队
- **限流防刷** - Redis 滑动窗口限流（API 200次/分钟，登录 30次/分钟）
- **CORS 白名单** - 仅允许配置的来源
- **安全 Headers** - HSTS/CSP/X-Frame-Options/XSS-Protection
- **SQL 注入防护** - 全程 SQLAlchemy ORM 参数化查询
- **密码加密** - bcrypt 哈希存储

## 🎨 UI 设计亮点

- **暗色渐变侧边栏** - Slate 到 Indigo 深色渐变，分类导航
- **毛玻璃卡片** - `backdrop-blur` + 半透明白色
- **现代登录页** - 暗色渐变 + 光晕装饰 + 毛玻璃卡片
- **流畅动画** - Framer Motion 页面切换、staggered 入场
- **响应式设计** - 完美适配桌面/平板/移动端
- **Noto Sans SC 字体** - 优雅中文显示

## 🛠 技术栈

### 后端
| 技术 | 用途 |
|------|------|
| **FastAPI** | 异步 Web 框架 |
| **SQLAlchemy** | ORM 数据库操作 |
| **SQLite / MySQL 8.0** | 数据库（开发/生产可切换） |
| **Redis 7** | 缓存 + 限流（滑动窗口 ZSET） |
| **Gunicorn + Uvicorn** | 生产级 WSGI 多进程部署 |
| **JWT (python-jose)** | 双 Token 认证 |
| **httpx** | 异步 AI API 调用 |
| **ReportLab** | PDF 生成 |
| **WebSocket** | 实时通信 |
| **Sentry** | 错误监控 |
| **Alembic** | 数据库迁移 |
| **pytest** | 单元测试 |
| **cryptography (Fernet)** | API Key 加密存储 |

### 前端
| 技术 | 用途 |
|------|------|
| **React 18** | UI 框架 |
| **Vite 5** | 极速构建 + 代码分包优化 |
| **Tailwind CSS 3** | 原子化 CSS |
| **Framer Motion** | 流畅动画 |
| **Zustand** | 轻量状态管理（内存存储） |
| **React Router 6** | 路由懒加载 |
| **Axios** | HTTP 客户端 + 401 自动刷新 |
| **React Icons** | 图标库 |
| **Chart.js** | 数据可视化 |
| **Service Worker** | PWA 离线缓存 |

### 基础设施
| 技术 | 用途 |
|------|------|
| **Docker + Docker Compose** | 容器编排 |
| **Nginx** | 反向代理 + SSL + Gzip |
| **GitHub Actions** | CI/CD（测试 + 构建 + 安全扫描） |
| **Trivy** | 安全漏洞扫描 |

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
2. 点击 **添加配置**，选择服务商（推荐 DeepSeek）
3. 填入 API Key，测试连接 → 设为默认
4. AI 助手、出题、错题诊断全部使用真实 AI！

**申请 API Key**：
- [DeepSeek](https://platform.deepseek.com/api_keys) ⭐ 便宜好用
- [月之暗面](https://platform.moonshot.cn/console/api-keys)
- [智谱 GLM](https://open.bigmodel.cn/usercenter/apikeys) 有免费额度
- [通义千问](https://dashscope.console.aliyun.com/apiKey)
- [OpenAI](https://platform.openai.com/api-keys)

## 🏭 生产部署

### 环境变量

```bash
# 复制生产配置模板
cp backend/.env.production backend/.env

# 生成随机密钥
openssl rand -hex 32   # SECRET_KEY
openssl rand -hex 16   # CRYPTO_SALT, Redis, MySQL 密码
```

### Docker Compose 一键部署（生产模式）

```bash
# 生成 SSL 证书（开发环境使用自签名）
bash nginx/gen-ssl.sh

# 启动所有服务
docker compose up -d --build

# 查看日志
docker compose logs -f
```

服务说明：
| 服务 | 端口 | 说明 |
|------|------|------|
| Nginx | 80/443 | 反向代理 + SSL |
| Frontend | - | Nginx 静态服务 |
| Backend | 8100 | Gunicorn 4 workers |
| MySQL | 3306 | 数据库 |
| Redis | 6379 | 缓存 + 限流 |

### CI/CD 管道

```yaml
# GitHub Actions 自动执行：
# 1. pytest 后端测试
# 2. vite build 前端构建
# 3. Trivy 安全扫描
# 4. Docker 镜像构建测试
```

## 📁 项目结构

```
exam-system/
├── backend/                          # 后端 (FastAPI)
│   ├── app/
│   │   ├── api/                     # API 路由（15 个模块）
│   │   │   ├── auth.py              # 认证 + Cookie 刷新
│   │   │   ├── questions.py         # 题库
│   │   │   ├── exams.py             # 考试
│   │   │   ├── ai.py                # AI 功能
│   │   │   ├── ai_config.py         # AI 配置管理 ⭐
│   │   │   ├── export.py            # PDF 导出
│   │   │   └── ...
│   │   ├── crypto.py                # API Key 加密 ⭐
│   │   ├── auth.py                  # JWT 双 Token
│   │   ├── rate_limit.py            # Redis 限流 ⭐
│   │   ├── cache.py                 # Redis 缓存
│   │   ├── ai_service.py            # AI 客户端
│   │   ├── pdf_export.py            # PDF 生成
│   │   ├── models.py                # 14 个数据模型
│   │   ├── schemas.py               # Pydantic 模式
│   │   ├── migrations.py            # 数据库迁移
│   │   └── main.py                  # 入口（Sentry/限流/CORS）
│   ├── tests/                       # 单元测试 ⭐
│   │   └── test_auth.py
│   ├── Dockerfile                   # Gunicorn 4 workers
│   ├── .env.production              # 生产配置模板
│   └── requirements.txt
├── frontend/                         # 前端 (React 18 + Vite 5)
│   ├── src/
│   │   ├── pages/                   # 20 个页面（全部懒加载 ⭐）
│   │   ├── components/              # Layout/EmptyState/LoadingSpinner
│   │   ├── stores/                  # Zustand 状态管理（内存 Token）
│   │   ├── services/                # Axios + 401 自动刷新队列 ⭐
│   │   ├── service-worker.js        # PWA 离线缓存 ⭐
│   │   └── App.jsx                  # 路由懒加载
│   ├── public/
│   │   └── manifest.json            # PWA 清单
│   ├── nginx.conf                   # 生产 Nginx 配置
│   └── vite.config.js               # 构建分包优化
├── nginx/
│   ├── gen-ssl.sh                   # 自签名证书生成
│   └── gen-ssl.ps1
├── .github/workflows/
│   └── ci-cd.yml                    # CI/CD 管道 ⭐
├── mysql/
│   └── init.sql                     # 数据库初始化
├── docker-compose.yml               # 完整服务编排 ⭐
└── README.md
```

## 📈 项目状态

| 类别 | 数量 | 状态 |
|------|------|------|
| 后端 API 路由文件 | 15 个 | ✅ 完成 |
| API 端点总数 | 70+ | ✅ 全部连通 |
| 前端页面 | 20 个 | ✅ 全部懒加载 |
| 数据库模型 | 14 个 | ✅ 完成 |
| AI 服务商支持 | 6 个 | ✅ 真实接入 |
| 题型支持 | 5 种 | ✅ 全部实现 |
| 生产级部署 | 8 项 | ✅ 已配置 |

### 生产级安全审计

| 项目 | 状态 | 说明 |
|------|------|------|
| 密码加密 | ✅ | bcrypt 哈希 |
| API 限流 | ✅ | Redis 滑动窗口 |
| API Key 加密 | ✅ | Fernet AES-256 |
| Token 安全 | ✅ | HttpOnly Cookie + 内存 |
| 401 自动刷新 | ✅ | 拦截器队列 |
| CSP/安全 Headers | ✅ | Nginx 配置 |
| HTTPS 配置 | ✅ | Nginx SSL |
| CORS 白名单 | ✅ | 环境变量配置 |
| SQL 注入防护 | ✅ | ORM 全程参数化 |
| 请求体限制 | ✅ | Nginx 10M |
| 错误监控 | ✅ | Sentry 集成 |
| 限流降级 | ✅ | Redis 不可用→内存模式 |

## 📝 更新日志

### v2.2 (2026-07) - CI/CD 稳定性 + 架构文档
- 🐛 **修复 CI/CD 循环导入** - WebSocket Manager 抽出到独立模块，解决 `main.py ↔ api/*` 循环
- 🐛 **修复 aiosmtplib 版本兼容** - 升级到 3.0+ 支持 Python 3.11
- 🐛 **优化 Docker 构建流程** - 使用 `docker/build-push-action@v5` + GHA 缓存
- 📖 **新增架构文档** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) - 5 层 DAG 依赖清单
- 🐛 **修复前端 Nginx 启动** - 根据 SSL 证书是否存在自动切换 HTTP/HTTPS 配置
- ✅ **完成度提升到 99%** - 补齐 AI 组卷难度分配、AI 诊断错误类型结构化、Git 提交自动同步

### v2.1 (2026-07) - 生产级强化
- 🛡️ **API Key 加密存储** - Fernet AES-256 加密，CRYPTO_SALT 环境变量
- 🛡️ **HttpOnly Cookie 认证** - Refresh Token 仅 Cookie 传输，防 XSS
- 🛡️ **Redis 限流器** - 支持多实例共享，滑动窗口 ZSET
- 🛡️ **Sentry 错误监控** - 生产环境实时告警
- 🚀 **Gunicorn 多进程** - 4 workers 生产部署
- 🚀 **CI/CD 管道** - GitHub Actions 测试 + 构建 + 安全扫描
- 🚀 **PWA 离线缓存** - Service Worker + manifest.json
- 🚀 **路由懒加载** - 20 个页面全部 React.lazy 分包
- 🚀 **前端构建优化** - 代码分包（vendor-react/vendor-ui）
- 📝 **结构化日志** - python-json-logger + 轮转
- ✅ **pytest 单元测试** - 基础测试框架
- 🐛 **统一日志** - print → logger 全部替换

### v2.0 (2025-10)
- ✨ 真实 AI API 接入（6 个服务商用户自定义配置）
- 🎨 全面 UI 改造（19 个页面毛玻璃 + 渐变设计）
- 🎨 社区页面全新设计
- ✨ 填空题题型支持
- ✨ PDF 导出（试卷/错题本/开发记录）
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