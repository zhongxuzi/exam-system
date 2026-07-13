"""邮件发送工具"""
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List, Optional

# SMTP 配置（从环境变量读取）
SMTP_HOST = os.getenv("SMTP_HOST", "")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
SMTP_FROM = os.getenv("SMTP_FROM", SMTP_USER)


async def send_email(
    to: str,
    subject: str,
    body: str,
    cc: Optional[List[str]] = None,
    is_html: bool = True
) -> bool:
    """发送邮件"""
    if not SMTP_HOST or not SMTP_USER or not SMTP_PASSWORD:
        return False  # 未配置 SMTP，跳过发送

    try:
        msg = MIMEMultipart('alternative')
        msg['From'] = SMTP_FROM
        msg['To'] = to
        msg['Subject'] = subject

        if cc:
            msg['Cc'] = ', '.join(cc)

        # 纯文本备用
        msg.attach(MIMEText(body.replace('<br>', '\n').replace('<p>', '').replace('</p>', '\n')
                            .replace('<b>', '').replace('</b>', '').replace('<a', '').replace('</a>', '')
                            .replace('<', '').replace('>', ''), 'plain', 'utf-8'))

        if is_html:
            msg.attach(MIMEText(body, 'html', 'utf-8'))

        # 使用同步 SMTP 在后台线程执行
        import threading
        def _send():
            try:
                server = smtplib.SMTP(SMTP_HOST, SMTP_PORT)
                server.starttls()
                server.login(SMTP_USER, SMTP_PASSWORD)
                server.sendmail(SMTP_FROM, [to] + (cc or []), msg.as_string())
                server.quit()
            except Exception as e:
                print(f"邮件发送失败: {e}")

        thread = threading.Thread(target=_send)
        thread.daemon = True
        thread.start()
        return True
    except Exception as e:
        print(f"邮件发送异常: {e}")
        return False


async def send_plan_reminder_email(to: str, name: str, plan_title: str, tasks: list) -> bool:
    """发送学习计划提醒邮件"""
    if not SMTP_HOST:
        return False

    task_list = ''.join([f'<li>{t}</li>' for t in tasks[:10]]) if tasks else '<li>查看计划详情</li>']
    body = f"""
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 12px; text-align: center;">
            <h1 style="color: #fff; margin: 0; font-size: 24px;">📚 学习计划提醒</h1>
        </div>
        <div style="padding: 24px; background: #f8f9ff; border-radius: 12px; margin-top: 16px;">
            <p style="font-size: 16px; color: #333;">Hi <b>{name}</b>,</p>
            <p style="font-size: 15px; color: #555;">你的学习计划 <b style="color: #667eea;">{plan_title}</b> 有新的待办任务：</p>
            <ul style="font-size: 14px; color: #444; line-height: 1.8;">{task_list}</ul>
            <div style="text-align: center; margin-top: 24px;">
                <a href="{os.getenv('FRONTEND_URL', 'http://localhost:5273')}/plans"
                   style="display: inline-block; padding: 12px 32px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                          color: #fff; text-decoration: none; border-radius: 8px; font-size: 15px;">
                    查看计划 →
                </a>
            </div>
        </div>
        <p style="text-align: center; color: #999; font-size: 12px; margin-top: 20px;">
            此邮件由考试系统自动发送，请勿回复
        </p>
    </div>
    """
    return await send_email(to, f"📚 学习计划提醒 - {plan_title}", body)