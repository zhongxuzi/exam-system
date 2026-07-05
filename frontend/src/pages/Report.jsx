import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiFileText, FiDownload, FiTrendingUp, FiCheckCircle, FiXCircle, FiClock } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Report() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)

  useEffect(() => { load() }, [days])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/stats/report', { params: { days } })
      setReport(res.data)
    } catch (e) {} finally { setLoading(false) }
  }

  const exportReport = () => {
    if (!report) return
    const content = `# 学习报告 - ${report.period}\n\n` +
      `- 考试次数: ${report.exam_count}\n` +
      `- 平均分: ${report.avg_score}\n` +
      `- 最高分: ${report.max_score}\n` +
      `- 答题总数: ${report.total_questions}\n` +
      `- 正确率: ${report.accuracy}%\n` +
      `- 错题数: ${report.wrong_count}\n` +
      `- 学习天数: ${report.study_days}\n` +
      `- 趋势: ${report.improvement}\n`
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'learning-report.md'; a.click()
    URL.revokeObjectURL(url)
    toast.success('报告已导出')
  }

  if (loading) return <LoadingSpinner />

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习报告</h1>
        <div className="flex gap-2">
          <select value={days} onChange={e => setDays(Number(e.target.value))} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value={7}>最近7天</option>
            <option value={30}>最近30天</option>
            <option value={90}>最近90天</option>
          </select>
          <button onClick={exportReport} className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm">
            <FiDownload className="w-4 h-4" /> 导出报告
          </button>
        </div>
      </div>

      {report && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: '考试次数', value: report.exam_count, icon: FiFileText, color: 'bg-blue-500' },
            { label: '平均分', value: report.avg_score, icon: FiTrendingUp, color: 'bg-green-500' },
            { label: '正确率', value: `${report.accuracy}%`, icon: FiCheckCircle, color: 'bg-purple-500' },
            { label: '学习天数', value: report.study_days, icon: FiClock, color: 'bg-yellow-500' },
          ].map((c, i) => (
            <motion.div key={c.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
              className="bg-white rounded-lg shadow p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{c.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{c.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white ${c.color}`}>
                  <c.icon className="w-6 h-6" />
                </div>
              </div>
            </motion.div>
          ))}
          <div className="col-span-2 lg:col-span-4 bg-white rounded-lg shadow p-5">
            <h3 className="font-semibold text-gray-900 mb-3">学习概况</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>最高分: <span className="font-bold text-primary-600">{report.max_score}</span></div>
              <div>错题数: <span className="font-bold text-red-500">{report.wrong_count}</span></div>
              <div>答题总数: <span className="font-bold">{report.total_questions}</span></div>
              <div>趋势: <span className={`font-bold ${report.improvement === '进步' ? 'text-green-600' : 'text-blue-600'}`}>{report.improvement}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
