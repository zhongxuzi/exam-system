import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FiBook, FiFileText, FiHeart, FiXCircle,
  FiClock, FiAward, FiArrowRight
} from 'react-icons/fi'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'

export default function Dashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [recentExams, setRecentExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [statsRes, examsRes] = await Promise.all([
        api.get('/stats/overview'),
        api.get('/exams/', { params: { limit: 5 } })
      ])
      setStats(statsRes.data)
      setRecentExams(Array.isArray(examsRes.data) ? examsRes.data : [])
    } catch (e) {
      // 拦截器已处理提示
    } finally {
      setLoading(false)
    }
  }

  const cards = [
    { label: '题目总数', value: stats?.total_questions ?? 0, icon: FiBook, color: 'bg-blue-500', to: '/questions' },
    { label: '参加考试', value: stats?.total_exams ?? 0, icon: FiFileText, color: 'bg-green-500', to: '/exams' },
    { label: '我的收藏', value: stats?.total_favorites ?? 0, icon: FiHeart, color: 'bg-pink-500', to: '/favorites' },
    { label: '错题数量', value: stats?.total_wrong ?? 0, icon: FiXCircle, color: 'bg-red-500', to: '/wrong-questions' }
  ]

  if (loading) {
    return <div className="text-gray-500">加载中...</div>
  }

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="text-2xl font-bold text-gray-900">
          你好，{user?.name || '同学'} 👋
        </h1>
        <p className="text-gray-500 mt-1">继续保持你的学习节奏吧！</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, idx) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
          >
            <Link
              to={c.to}
              className="block bg-white rounded-lg shadow hover:shadow-md p-5 transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">{c.label}</p>
                  <p className="text-2xl font-bold text-gray-900 mt-2">{c.value}</p>
                </div>
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-white ${c.color}`}>
                  <c.icon className="w-6 h-6" />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="bg-white rounded-lg shadow p-5"
        >
          <div className="flex items-center gap-3">
            <FiAward className="w-6 h-6 text-yellow-500" />
            <div>
              <p className="text-sm text-gray-500">平均分</p>
              <p className="text-xl font-bold text-gray-900">
                {stats?.avg_score != null ? Number(stats.avg_score).toFixed(1) : '--'}
              </p>
            </div>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="bg-white rounded-lg shadow p-5"
        >
          <div className="flex items-center gap-3">
            <FiClock className="w-6 h-6 text-primary-500" />
            <div>
              <p className="text-sm text-gray-500">学习天数</p>
              <p className="text-xl font-bold text-gray-900">
                {stats?.study_days ?? 0} 天
              </p>
            </div>
          </div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
        className="bg-white rounded-lg shadow p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">最近考试</h2>
          <Link to="/exams" className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1">
            查看全部 <FiArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recentExams.length === 0 ? (
          <p className="text-gray-400 text-center py-8">暂无数据</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentExams.map((exam) => (
              <Link
                key={exam.exam_id}
                to={`/exams/${exam.exam_id}`}
                className="flex items-center justify-between py-3 hover:bg-gray-50 px-2 rounded transition-colors"
              >
                <div>
                  <p className="font-medium text-gray-900">{exam.title}</p>
                  <p className="text-sm text-gray-500">
                    {exam.question_count} 题 · {exam.duration} 分钟 · 总分 {exam.total_score}
                  </p>
                </div>
                <FiArrowRight className="w-4 h-4 text-gray-400" />
              </Link>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  )
}
