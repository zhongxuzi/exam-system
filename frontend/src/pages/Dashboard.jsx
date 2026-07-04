import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import api from '../services/api'
import { RiBookReadLine, RiFileListLine, RiHeartLine, RiErrorWarningLine, RiArrowRightLine, RiTimeLine, RiTrophyLine } from 'react-icons/ri'

const statDefs = [
  { key: 'total_questions', label: '题目总数', icon: RiBookReadLine, gradient: 'from-violet-500 to-purple-500' },
  { key: 'total_exams', label: '已完成考试', icon: RiFileListLine, gradient: 'from-emerald-500 to-teal-500' },
  { key: 'total_favorites', label: '收藏题目', icon: RiHeartLine, gradient: 'from-rose-500 to-pink-500' },
  { key: 'total_wrong', label: '错题数量', icon: RiErrorWarningLine, gradient: 'from-amber-500 to-orange-500' },
]

export default function Dashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState({})
  const [scores, setScores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      const [ovRes, scRes] = await Promise.all([
        api.get('/stats/overview'),
        api.get('/stats/scores', { params: { days: 30 } })
      ])
      setStats(ovRes.data)
      setScores((scRes.data?.scores || []).slice(0, 8))
    } catch (err) {
      console.error('Failed to fetch dashboard:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-rose-500 to-rose-600 rounded-3xl p-6 text-white shadow-lg shadow-rose-200">
        <p className="text-rose-100 text-sm mb-1">
          {new Date().getHours() < 12 ? '早上好' : new Date().getHours() < 18 ? '下午好' : '晚上好'}
        </p>
        <h1 className="text-xl font-bold">{user?.name || '同学'}</h1>
        <p className="text-rose-100 text-sm mt-2">今天也要加油学习哦~</p>

        <div className="mt-4 flex gap-4">
          <div className="bg-white/15 rounded-2xl px-4 py-2.5">
            <p className="text-rose-100 text-xs">正确率</p>
            <p className="text-white font-semibold text-lg">
              {stats.total_exams > 0 && scores.length > 0
                ? Math.round(scores.reduce((sum, s) => sum + (s.score || 0), 0) / scores.length)
                : '--'}%
            </p>
          </div>
          <div className="bg-white/15 rounded-2xl px-4 py-2.5">
            <p className="text-rose-100 text-xs">考试次数</p>
            <p className="text-white font-semibold text-lg">{stats.total_exams || 0}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {statDefs.map((s, i) => (
          <motion.div
            key={s.key}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm"
          >
            <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${s.gradient} flex items-center justify-center mb-3`}>
              <s.icon className="w-4 h-4 text-white" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats[s.key] || 0}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900">最近考试</h2>
          <button className="text-sm text-rose-500 flex items-center gap-1 hover:text-rose-600">
            查看全部 <RiArrowRightLine className="w-4 h-4" />
          </button>
        </div>

        {scores.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <RiTrophyLine className="w-6 h-6 text-gray-400" />
            </div>
            <p className="text-sm text-gray-500">暂无考试记录</p>
            <p className="text-xs text-gray-400 mt-1">完成一场考试开始积累成绩吧</p>
          </div>
        ) : (
          <div className="space-y-2">
            {scores.map((s, i) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    (s.score || 0) >= 85 ? 'bg-emerald-100 text-emerald-600' :
                    (s.score || 0) >= 60 ? 'bg-amber-100 text-amber-600' :
                    'bg-rose-100 text-rose-600'
                  }`}>
                    <RiTrophyLine className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">考试记录 #{i + 1}</p>
                    <p className="text-xs text-gray-400">
                      <RiTimeLine className="inline w-3 h-3 mr-0.5" />
                      {new Date(s.date).toLocaleDateString('zh-CN')}
                    </p>
                  </div>
                </div>
                <span className={`text-sm font-bold ${
                  (s.score || 0) >= 85 ? 'text-emerald-600' :
                  (s.score || 0) >= 60 ? 'text-amber-600' :
                  'text-rose-600'
                }`}>{s.score || 0}分</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
