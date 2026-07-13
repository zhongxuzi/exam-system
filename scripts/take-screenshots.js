/**
 * 自动截图脚本 - 使用 Playwright 遍历项目页面并截图
 *
 * 使用方式：
 *   1. 启动后端：cd backend && uvicorn app.main:app --reload --port 8000
 *   2. 启动前端：cd frontend && npm run dev
 *   3. 运行本脚本：node scripts/take-screenshots.js
 *
 * 截图会保存到 docs/screenshots/ 目录
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5273';
const OUTPUT_DIR = path.join(__dirname, '..', 'docs', 'screenshots');

// 三种角色账号（seed.py 初始化）
const ACCOUNTS = {
  student:  { email: 'student@example.com',  password: 'student123'  },
  teacher:  { email: 'teacher@example.com',  password: 'teacher123'  },
  admin:    { email: 'admin@example.com',    password: 'admin123'    }
};

// 页面列表（按账号分组，减少重复登录）
const PAGES = [
  // === 学生账号 ===
  { key: 'dashboard',        path: '/',                 title: '学习仪表盘',       account: 'student' },
  { key: 'exams',            path: '/exams',            title: '考试中心',         account: 'student' },
  { key: 'favorites',        path: '/favorites',        title: '我的收藏',         account: 'student' },
  { key: 'wrong-questions',  path: '/wrong-questions',  title: '错题本',           account: 'student' },
  { key: 'study-plan',       path: '/study-plan',       title: '学习计划',         account: 'student' },
  { key: 'ai-assistant',     path: '/ai-assistant',     title: 'AI 学习助手',      account: 'student' },
  { key: 'knowledge-points', path: '/knowledge-points', title: '知识点图谱',       account: 'student' },
  { key: 'analytics',        path: '/analytics',        title: '学习分析',         account: 'student' },
  { key: 'ranking',          path: '/ranking',          title: '成绩排名',         account: 'student' },
  { key: 'report',           path: '/report',           title: '学习报告',         account: 'student' },
  { key: 'social',           path: '/social',           title: '学习社区',         account: 'student' },
  { key: 'profile',          path: '/profile',          title: '个人中心',         account: 'student' },
  // === 教师账号 ===
  { key: 'question-bank',    path: '/questions',        title: '题库管理',         account: 'teacher' },
  { key: 'ai-config',        path: '/ai-config',        title: 'AI 配置',          account: 'teacher' },
  { key: 'comments',         path: '/comments',         title: '教师批注',         account: 'teacher' },
  // === 管理员账号 ===
  { key: 'admin-users',      path: '/admin/users',      title: '用户管理',         account: 'admin'   },
  { key: 'dev-logs',         path: '/dev-logs',         title: '开发记录',         account: 'admin'   },
  // === 无需登录 ===
  { key: 'login',            path: '/login',            title: '登录页面',         account: null      }
];

async function login(page, account) {
  await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle' });
  await page.waitForSelector('input[type="email"], input[name="email"], input[placeholder*="邮"]', { timeout: 10000 });

  // 尝试多种选择器
  const emailInput = page.locator('input[type="email"], input[name="email"], input[placeholder*="邮"]').first();
  const passwordInput = page.locator('input[type="password"], input[name="password"]').first();

  await emailInput.fill(account.email);
  await passwordInput.fill(account.password);

  await Promise.all([
    page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 15000 }).catch(() => {}),
    page.locator('button[type="submit"], button:has-text("登录")').first().click()
  ]);

  // 等待仪表盘加载
  await page.waitForTimeout(1500);
}

async function main() {
  // 确保输出目录存在
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    console.log(`✓ 创建目录: ${OUTPUT_DIR}`);
  }

  console.log(`\n📸 开始截图 - 目标: ${FRONTEND_URL}`);
  console.log(`📁 输出目录: ${OUTPUT_DIR}\n`);

  const browser = await chromium.launch({ headless: true });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,  // 2 倍图，清晰度更高
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai'
  });

  const page = await context.newPage();

  // 关闭动画以获得稳定截图
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-duration: 0s !important;
        animation-delay: 0s !important;
        transition-duration: 0s !important;
      }
    `
  }).catch(() => {});

  let currentAccount = null;

  for (const p of PAGES) {
    console.log(`  → 截图: ${p.title} (${p.path})`);

    try {
      // 登录页不需要账号
      if (!p.account) {
        await context.clearCookies();
        await page.goto(`${FRONTEND_URL}${p.path}`, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(2000);
      } else {
        // 需要登录且账号不同则重新登录（否则使用 SPA 内部导航）
        if (p.account !== currentAccount) {
          await context.clearCookies();
          await page.goto(`${FRONTEND_URL}/login`, { waitUntil: 'networkidle' });
          await login(page, ACCOUNTS[p.account]);
          currentAccount = p.account;
        }

        // 使用 SPA 客户端路由（不 reload 页面，保持 token 内存状态）
        await page.evaluate((path) => {
          window.history.pushState({}, '', path);
          window.dispatchEvent(new PopStateEvent('popstate'));
        }, p.path);

        // 等待新页面渲染 + 数据加载
        await page.waitForTimeout(2500);
        // 等待网络稳定
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
      }

      // 隐藏可能的 toast 通知
      await page.evaluate(() => {
        document.querySelectorAll('.toast, [role="status"], .Toastify__toast').forEach(el => el.style.display = 'none');
      }).catch(() => {});

      // 截图
      const filename = `${String(PAGES.indexOf(p) + 1).padStart(2, '0')}-${p.key}.png`;
      await page.screenshot({
        path: path.join(OUTPUT_DIR, filename),
        fullPage: false  // 只截视口
      });

      console.log(`    ✓ 已保存: ${filename}`);
    } catch (err) {
      console.error(`    ✗ 失败: ${p.title} - ${err.message}`);
    }
  }

  await browser.close();
  console.log(`\n✅ 截图完成！共 ${PAGES.length} 张图片保存到 ${OUTPUT_DIR}\n`);
}

main().catch((err) => {
  console.error('❌ 截图脚本出错:', err);
  process.exit(1);
});
