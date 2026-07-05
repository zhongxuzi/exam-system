/**
 * PDF 导出工具（基于浏览器打印）
 */

export function exportToPDF(title, contentHTML) {
  const printWindow = window.open('', '_blank')
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        body { font-family: 'Microsoft YaHei', sans-serif; padding: 40px; color: #333; }
        h1 { text-align: center; color: #1a1a1a; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
        .question { margin: 20px 0; padding: 15px; border: 1px solid #e5e7eb; border-radius: 8px; }
        .question-num { font-weight: bold; color: #3b82f6; }
        .options { margin: 10px 0 10px 20px; }
        .option { margin: 5px 0; }
        .answer { color: #059669; font-weight: bold; margin-top: 8px; }
        .analysis { color: #6b7280; font-size: 14px; margin-top: 5px; padding: 8px; background: #f9fafb; border-radius: 4px; }
        .footer { text-align: center; color: #9ca3af; margin-top: 40px; font-size: 12px; }
        @media print { body { padding: 20px; } }
      </style>
    </head>
    <body>
      <h1>${title}</h1>
      ${contentHTML}
      <div class="footer">导出时间：${new Date().toLocaleString('zh-CN')}</div>
      <script>window.onload = () => { window.print(); }</script>
    </body>
    </html>
  `)
  printWindow.document.close()
}

export function formatQuestionsForPDF(questions, showAnswer = true) {
  return questions.map((q, i) => {
    let html = `<div class="question">`
    html += `<div><span class="question-num">${i + 1}. </span>[${getTypeName(q.type)}] ${q.content}</div>`
    if (q.options && q.options.length > 0) {
      html += `<div class="options">`
      q.options.forEach((opt, j) => {
        html += `<div class="option">${String.fromCharCode(65 + j)}. ${opt}</div>`
      })
      html += `</div>`
    }
    if (showAnswer && q.answer) {
      html += `<div class="answer">答案：${q.answer}</div>`
    }
    if (showAnswer && q.analysis) {
      html += `<div class="analysis">解析：${q.analysis}</div>`
    }
    html += `</div>`
    return html
  }).join('')
}

function getTypeName(type) {
  const names = { single_choice: '单选', multiple_choice: '多选', text: '主观', code: '编程' }
  return names[type] || type
}
