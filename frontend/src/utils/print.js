/**
 * 打印工具 - 使用浏览器原生打印功能生成 PDF
 */

/**
 * 打印指定元素内容
 * @param {string} title 页面标题
 * @param {string} content HTML 内容
 * @param {object} options 可选配置
 */
export function printContent(title, content, options = {}) {
  const printWindow = window.open('', '_blank', 'width=900,height=700')
  if (!printWindow) {
    alert('浏览器阻止了弹窗，请允许后重试')
    return
  }

  const styles = options.styles || `
    body { font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; padding: 30px; color: #333; }
    h1 { text-align: center; margin-bottom: 8px; color: #1f2937; }
    .header { text-align: center; color: #6b7280; margin-bottom: 24px; font-size: 14px; }
    .item { border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px; page-break-inside: avoid; }
    .item-title { font-weight: 600; margin-bottom: 8px; }
    .label { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; margin-right: 8px; }
    .label-easy { background: #d1fae5; color: #065f46; }
    .label-medium { background: #fef3c7; color: #92400e; }
    .label-hard { background: #fee2e2; color: #991b1b; }
    .content { margin: 8px 0; line-height: 1.6; }
    .answer { color: #059669; }
    .wrong { color: #dc2626; }
    .analysis { background: #f9fafb; padding: 10px; border-radius: 6px; margin-top: 8px; color: #4b5563; font-size: 14px; }
    .footer { margin-top: 30px; text-align: center; color: #9ca3af; font-size: 12px; }
    @media print {
      body { padding: 15px; }
      .item { page-break-inside: avoid; }
    }
  `

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8">
        <title>${title}</title>
        <style>${styles}</style>
      </head>
      <body>
        <h1>${title}</h1>
        <div class="header">生成时间：${new Date().toLocaleString('zh-CN')}</div>
        ${content}
        <div class="footer">— 在线考试题库系统 —</div>
      </body>
    </html>
  `)

  printWindow.document.close()

  // 等待内容加载完成
  setTimeout(() => {
    printWindow.focus()
    printWindow.print()
  }, 300)
}

/**
 * 导出错题本
 */
export function printWrongQuestions(items) {
  const content = items.map((w, idx) => {
    const q = w.question || {}
    const options = q.options ? q.options.map((opt, i) =>
      `<div>${String.fromCharCode(65 + i)}. ${opt}</div>`
    ).join('') : ''

    return `
      <div class="item">
        <div class="item-title">
          第 ${idx + 1} 题
          <span class="label label-${q.difficulty || 'medium'}">${
            q.difficulty === 'easy' ? '简单' : q.difficulty === 'hard' ? '困难' : '中等'
          }</span>
          <span style="color: #6b7280; font-size: 13px;">错误次数：${w.retry_count || 1}</span>
        </div>
        <div class="content"><strong>题目：</strong>${q.content || ''}</div>
        ${options ? `<div class="content">${options}</div>` : ''}
        <div class="content wrong"><strong>我的答案：</strong>${w.user_answer || '未作答'}</div>
        <div class="content answer"><strong>正确答案：</strong>${w.correct_answer || q.answer || ''}</div>
        ${q.analysis ? `<div class="analysis"><strong>解析：</strong>${q.analysis}</div>` : ''}
        ${w.notes ? `<div class="analysis" style="background:#fffbeb;color:#78350f;"><strong>我的笔记：</strong>${w.notes}</div>` : ''}
      </div>
    `
  }).join('')

  printContent('错题本', content)
}

/**
 * 导出考试试卷
 */
export function printExamPaper(exam, questions, includeAnswer = false) {
  const content = questions.map((q, idx) => {
    const options = q.options ? q.options.map((opt, i) =>
      `<div>${String.fromCharCode(65 + i)}. ${opt}</div>`
    ).join('') : ''

    return `
      <div class="item">
        <div class="item-title">
          第 ${idx + 1} 题
          <span class="label label-${q.difficulty || 'medium'}">${
            q.difficulty === 'easy' ? '简单' : q.difficulty === 'hard' ? '困难' : '中等'
          }</span>
        </div>
        <div class="content">${q.content}</div>
        ${options ? `<div class="content">${options}</div>` : ''}
        ${!includeAnswer ? '<div class="content" style="border-top:1px dashed #ccc;padding-top:10px;color:#9ca3af;">答：__________________________</div>' : ''}
        ${includeAnswer ? `<div class="content answer"><strong>参考答案：</strong>${q.answer}</div>` : ''}
        ${includeAnswer && q.analysis ? `<div class="analysis"><strong>解析：</strong>${q.analysis}</div>` : ''}
      </div>
    `
  }).join('')

  const info = `
    <div style="margin-bottom: 20px; padding: 12px; background: #f3f4f6; border-radius: 8px;">
      ${exam.description ? `<div>${exam.description}</div>` : ''}
      <div style="margin-top: 8px; color: #6b7280; font-size: 13px;">
        考试时长：${exam.duration} 分钟 | 总分：${exam.total_score} 分 | 题目数量：${questions.length}
      </div>
    </div>
  `

  printContent(exam.title, info + content)
}

/**
 * 导出考试成绩单
 */
export function printExamRecord(exam, record, questions) {
  const info = `
    <div style="margin-bottom: 20px; padding: 16px; background: #f3f4f6; border-radius: 8px;">
      <div style="font-size: 24px; text-align: center; color: #059669; margin-bottom: 12px;">
        <strong>得分：${record.score} / ${exam.total_score}</strong>
      </div>
      <div style="color: #6b7280;">考试：${exam.title}</div>
      <div style="color: #6b7280;">提交时间：${new Date(record.created_at).toLocaleString('zh-CN')}</div>
    </div>
  `

  const content = questions.map((q, idx) => {
    const userAnswer = record.answers?.[q.question_id]
    const isCorrect = record.correctness?.[q.question_id]

    return `
      <div class="item">
        <div class="item-title">
          第 ${idx + 1} 题
          <span class="label label-${isCorrect ? 'easy' : 'hard'}">${isCorrect ? '正确' : '错误'}</span>
        </div>
        <div class="content">${q.content}</div>
        <div class="content ${isCorrect ? 'answer' : 'wrong'}"><strong>我的答案：</strong>${userAnswer || '未作答'}</div>
        <div class="content answer"><strong>正确答案：</strong>${q.answer}</div>
        ${q.analysis ? `<div class="analysis"><strong>解析：</strong>${q.analysis}</div>` : ''}
      </div>
    `
  }).join('')

  printContent(`${exam.title} - 成绩单`, info + content)
}

/**
 * 通用打印任意 HTML
 */
export function printHTML(title, html) {
  printContent(title, html)
}
