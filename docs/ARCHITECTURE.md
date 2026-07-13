# 后端架构与模块依赖关系

> 本文档描述 `backend/app` 目录下所有 Python 模块的分层结构和依赖关系，帮助开发者理解代码组织并避免循环导入。

## 一、模块分层（5 层 DAG）

```
┌─────────────────────────────────────────────────────────────┐
│  L5 入口层：main.py                                          │
│      注册路由、中间件、生命周期钩子、WebSocket 端点          │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  L4 业务 API 层：api/*.py（15 个）                           │
│      auth · questions · favorites · wrong_questions          │
│      exams · plans · ai · ai_config · stats · comments       │
│      knowledge_points · social · dev_logs · export · groups  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  L3 领域服务层                                                │
│      auth.py（JWT 认证核心）                                  │
│      ai_service.py（AI 客户端工厂）                           │
│      seed.py（数据种子）                                      │
│      migrations.py（数据库迁移）                              │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  L2 数据模型层：models.py                                     │
│      User / Question / Exam / Favorite / WrongQuestion       │
│      StudyPlan / Comment / Discussion / DevLog / AIConfig    │
│      AIGeneration / AIConversation / Share / ExamRecord ...  │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  L1 基础设施层                                                │
│      database.py（SQLAlchemy 引擎）                           │
│      cache.py（Redis 客户端）                                 │
│      crypto.py（Fernet 加密）                                 │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│  L0 叶子层（无内部依赖）                                       │
│      config.py（环境变量配置）                                │
│      schemas.py（Pydantic 请求/响应模型）                     │
│      rate_limit.py（限流中间件）                              │
│      websocket_manager.py（WS 连接管理）                      │
│      email_utils.py（邮件发送）                               │
│      pdf_export.py（PDF 生成）                                │
└─────────────────────────────────────────────────────────────┘
```

**依赖方向严格自上而下**：上层可以依赖下层，下层不可依赖上层。

---

## 二、各模块导入清单

### 入口层

**`main.py`** — 应用入口
```python
from .config import settings
from .database import engine, Base, SessionLocal
from .rate_limit import rate_limit_middleware, init_rate_limiter
from .cache import redis_client, REDIS_AVAILABLE
from .auth import get_current_user
from .api import (auth, questions, favorites, wrong_questions, exams,
                  plans, ai, ai_config, stats, comments, knowledge_points,
                  social, dev_logs, export, groups)
from .websocket_manager import manager, ConnectionManager
# 懒加载：.migrations, .seed, .auth.verify_token
```

### L0 叶子层（零内部依赖）

| 模块 | 职责 |
|------|------|
| `config.py` | Pydantic Settings，读取环境变量 |
| `schemas.py` | 所有 API 的 Pydantic 请求/响应模型 |
| `rate_limit.py` | Redis 滑动窗口限流器 |
| `websocket_manager.py` | ConnectionManager 单例，管理 WS 连接 |
| `email_utils.py` | SMTP 邮件发送 + 学习计划提醒模板 |
| `pdf_export.py` | ReportLab 生成试卷/错题/开发日志 PDF |

### L1 基础设施层

**`database.py`**
```python
from .config import settings  # DATABASE_URL
```

**`cache.py`**
```python
from .config import settings  # REDIS_URL
```

**`crypto.py`** — Fernet 加密 API Key
```python
# 函数内懒加载：from .config import settings
```

### L2 数据模型层

**`models.py`**
```python
from .database import Base
```

**`migrations.py`**
```python
from .database import engine
```

### L3 领域服务层

**`auth.py`** — 认证核心（JWT + bcrypt + RBAC）
```python
from .config import settings
from .database import get_db
from .models import User
```

**`ai_service.py`** — AI 客户端工厂
```python
# 函数内懒加载：from .models import AIConfig
```

**`seed.py`**
```python
from .models import User, Question, Exam, StudyPlan, DevLog
from .auth import get_password_hash
```

### L4 业务 API 层

所有 API 模块统一遵循以下依赖模式：

```python
from ..database import get_db          # 数据库会话
from ..models import <ORM 模型>         # 数据模型
from ..schemas import <Pydantic 模型>   # 请求/响应
from ..auth import get_current_user    # 认证依赖
# 可选：..websocket_manager, ..cache, ..crypto, ..ai_service, ..pdf_export
```

| 模块 | 特殊依赖 |
|------|---------|
| `api/auth.py` | `..config`（懒加载） |
| `api/favorites.py` | `..websocket_manager`（收藏变更广播） |
| `api/exams.py` | `..websocket_manager`（错题更新广播） |
| `api/social.py` | `..websocket_manager`（帖子/回复推送） |
| `api/plans.py` | `..email_utils`（邮件提醒） |
| `api/ai.py` | `..ai_service`（AI 客户端） |
| `api/ai_config.py` | `..crypto`, `..ai_service`（Key 加解密+测试） |
| `api/stats.py` | `..cache`（统计数据缓存） |
| `api/export.py` | `..pdf_export`（PDF 生成） |

---

## 三、关键设计模式

### 1. WebSocket 连接管理器独立化 ⭐

**问题**：早期把 `ConnectionManager` 定义在 `main.py`，API 模块要发消息就 `from ..main import manager` → **循环导入**！

**解决**：将其抽出到独立的 `websocket_manager.py`（零依赖模块）。

```python
# backend/app/websocket_manager.py
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
    async def send_to_user(self, user_id, message): ...

manager = ConnectionManager()  # 全局单例
```

所有需要广播的地方：
```python
from ..websocket_manager import manager
await manager.send_to_user(user_id, {"type": "xxx", "data": ...})
```

### 2. 懒加载解耦

某些场景使用**函数内导入**避免启动时依赖：

| 场景 | 原因 |
|------|------|
| `main.py` 内 `run_migrations` | 启动流程按需触发，避免测试收集时执行 |
| `main.py` 内 `init_seed_data` | 生产环境可跳过 |
| `crypto.py` 内 `settings` | 避免 `config → crypto → config` 潜在环 |
| `api/exams.py` 广播错题 | 只在提交时才导入 manager |

### 3. 单一入口注册路由

```python
# main.py
from .api import (auth, questions, favorites, ...)

routers = [auth.router, questions.router, favorites.router, ...]
for r in routers:
    app.include_router(r)
```

---

## 四、循环导入风险评估

| 风险点 | 状态 | 说明 |
|--------|------|------|
| `main ↔ api/*` | ✅ 已解决 | WebSocket 管理器已独立 |
| `ai_service ↔ models` | ✅ 无风险 | 单向依赖 + 懒加载防御 |
| `api/* ↔ api/*` | ✅ 无风险 | API 层之间无横向依赖 |
| `config ↔ crypto` | ✅ 无风险 | 单向依赖 |

**当前依赖图是一个严格的 5 层 DAG，无循环导入。**

---

## 五、扩展新模块的规范

添加新 API 模块时请遵循：

1. **文件放在 `app/api/` 下**
2. **导入顺序**：
   ```python
   # 1. 标准库
   from datetime import datetime
   
   # 2. 第三方库
   from fastapi import APIRouter, Depends
   from sqlalchemy.orm import Session
   
   # 3. 项目内部（严格自下而上）
   from ..database import get_db
   from ..models import YourModel
   from ..schemas import YourSchema
   from ..auth import get_current_user
   ```
3. **禁止**：`from ..main import xxx`（会导致循环）
4. **禁止**：`from ..api.other_module import xxx`（API 层之间不应互相依赖，共用逻辑抽到 L3 领域服务层）
5. **需要广播 WebSocket 消息**：`from ..websocket_manager import manager`
6. **需要发邮件**：`from ..email_utils import send_email`
7. **需要缓存**：`from ..cache import cache_get, cache_set`
8. **在 `main.py` 中注册**：加入 `from .api import (...)` 和 `routers` 列表

---

## 六、目录树

```
backend/app/
├── __init__.py
├── main.py                    # L5 入口
│
├── config.py                  # L0 配置
├── schemas.py                 # L0 请求/响应
├── rate_limit.py              # L0 限流
├── websocket_manager.py       # L0 WS 管理器 ⭐
├── email_utils.py             # L0 邮件
├── pdf_export.py              # L0 PDF
│
├── database.py                # L1 数据库
├── cache.py                   # L1 缓存
├── crypto.py                  # L1 加密
│
├── models.py                  # L2 ORM 模型
├── migrations.py              # L2 迁移
│
├── auth.py                    # L3 认证核心
├── ai_service.py              # L3 AI 客户端
├── seed.py                    # L3 种子数据
│
└── api/                       # L4 业务 API
    ├── __init__.py            # (空)
    ├── auth.py                # 用户认证
    ├── questions.py           # 题库 CRUD + 导入导出
    ├── favorites.py           # 收藏
    ├── wrong_questions.py     # 错题本
    ├── exams.py               # 考试
    ├── plans.py               # 学习计划
    ├── ai.py                  # AI 出题/诊断/组卷
    ├── ai_config.py           # AI 配置（加密）
    ├── stats.py               # 数据分析
    ├── comments.py            # 教师批注
    ├── knowledge_points.py    # 知识点管理
    ├── social.py              # 社交讨论
    ├── dev_logs.py            # 开发日志 + Git 同步
    ├── export.py              # PDF 导出
    └── groups.py              # 班级分组
```
