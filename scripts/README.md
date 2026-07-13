# 📸 项目截图脚本

使用 [Playwright](https://playwright.dev/) 自动遍历项目页面并截图，用于 README、文档、演示等场景。

## 前置条件

1. **启动后端**（另一个终端）：
   ```powershell
   cd backend
   $env:DATABASE_URL='sqlite:///./dev.db'
   $env:SECRET_KEY='dev-secret-key-abc123'
   $env:DEBUG='true'
   $env:REDIS_URL=''
   $env:DISABLE_RATE_LIMIT='true'
   uvicorn app.main:app --reload --port 8000
   ```
   > 首次启动会自动创建种子数据（3 个测试账号 + 示例题库）

2. **启动前端**（另一个终端）：
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   前端默认在 `http://localhost:5273` 运行

## 使用方式

```powershell
cd scripts
npm install
npm run screenshots
```

首次运行会自动下载 Chromium 浏览器（约 150MB）。

## 输出

截图会保存到 `docs/screenshots/` 目录，按功能模块编号命名：

```
docs/screenshots/
├── 01-dashboard.png            # 学习仪表盘
├── 02-question-bank.png        # 题库管理
├── 03-exams.png                # 考试中心
├── 04-favorites.png            # 我的收藏
├── 05-wrong-questions.png      # 错题本
├── 06-study-plan.png           # 学习计划
├── 07-ai-assistant.png         # AI 学习助手
├── 08-ai-config.png            # AI 配置
├── 09-knowledge-points.png     # 知识点图谱
├── 10-analytics.png            # 学习分析
├── 11-ranking.png              # 成绩排名
├── 12-report.png               # 学习报告
├── 13-social.png               # 学习社区
├── 14-comments.png             # 教师批注
├── 15-dev-logs.png             # 开发记录
├── 16-admin-users.png          # 用户管理
├── 17-profile.png              # 个人中心
└── 18-login.png                # 登录页面
```

## 使用的测试账号

脚本会根据页面权限自动切换以下账号（seed.py 中定义）：

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 学生 | `student@example.com` | `student123` |
| 教师 | `teacher@example.com` | `teacher123` |
| 管理员 | `admin@example.com` | `admin123` |

## 配置

如果前端端口不是 `5273`，设置环境变量：

```powershell
$env:FRONTEND_URL='http://localhost:3000'
npm run screenshots
```

## 参数说明

- **视口**：1440 × 900（笔记本典型分辨率）
- **DPR**：2（2 倍图，清晰度更高）
- **截图区域**：仅视口（不含滚动区域），如需全页截图，修改 `take-screenshots.js` 中 `fullPage: true`
- **等待策略**：`networkidle` + 额外 2s 让动画/图表完成

## 更新 README 中的图片路径

截图完成后，将 README 中的 AI 生成图片链接替换为本地路径：

```markdown
<!-- 替换前 -->
<img src="https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?..." />

<!-- 替换后 -->
<img src="docs/screenshots/01-dashboard.png" alt="Dashboard" />
```
