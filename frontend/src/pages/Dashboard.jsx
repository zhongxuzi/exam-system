import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  FiBook, FiFileText, FiHeart, FiXCircle, FiTrendingUp,
  FiArrowRight, FiZap, FiTarget, FiClock, FiAward
} from 'react-icons/fi'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } }
}
const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } }
}

export default function Dashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState(null)
  const [recentExams, setRecentExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [s, e] = await Promise.allSettled([
          api.get('/stats/overview'),
          api.get('/exams/', { params: { limit: 3 } })
        ])
        if (s.status === 'fulfilled') setStats(s.value.data)
        if (e.status === 'fulfilled') setRecentExams(Array.isArray(e.value.data) ? e.value.data : [])
      } catch (e) {} finally { setLoading(false) }
    }
    load()
  }, [])

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 6) return '夜深了'
    if (h < 12) return '早上好'
    if (h < 14) return '中午好'
    if (h < 18) return '下午好'
    return '晚上好'
  }

  const statCards = [
    { label: '题库总量', value: stats?.total_questions ?? 0, icon: FiBook, color: 'from-blue-500 to-cyan-500', bg: 'bg-blue-50', link: '/questions' },
    { label: '考试场次', value: stats?.total_exams ?? 0, icon: FiFileText, color: 'from-purple-500 to-pink-500', bg: 'bg-purple-50', link: '/exams' },
    { label: '我的收藏', value: stats?.total_favorites ?? 0, icon: FiHeart, color: 'from-red-500 to-rose-500', bg: 'bg-red-50', link: '/favorites' },
    { label: '错题数量', value: stats?.total_wrong ?? 0, icon: FiXCircle, color: 'from-amber-500 to-orange-500', bg: 'bg-amber-50', link: '/wrong-questions' },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="spinner" />
      </div>
    )
  }

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-8">
      {/* 欢迎区域 */}
      <motion.div variants={item} className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 p-8 text-white">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-20 -right-20 w-60 h-60 bg-white rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-60 h-60 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative z-10">
          <p className="text-indigo-100 text-sm font-medium">{greeting()}</p>
          <h1 className="text-3xl font-bold mt-1">{user?.name || '同学'}</h1>
          <p className="text-indigo-100/80 mt-2 max-w-md">
            {user?.role === 'student' ? '今天也要加油学习哦！坚持就是胜利。' : '欢迎回到智慧题库系统，祝您工作顺利。'}
          </p>
          <div className="flex gap-3 mt-6">
            <Link to="/questions" className="px-5 py-2.5 bg-white/20 backdrop-blur-sm rounded-xl text-sm font-semibold hover:bg-white/30 transition-colors flex items-center gap-2">
              <FiBook className="w-4 h-4" /> 开始刷题
            </Link>
            <Link to="/exams" className="px-5 py-2.5 bg-white/10 backdrop-blur-sm rounded-xl text-sm font-medium hover:bg-white/20 transition-colors flex items-center gap-2">
              <FiFileText className="w-4 h-4" /> 参加考试
            </Link>
          </div>
        </div>
      </motion.div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card, idx) => (
          <motion.div key={card.label} variants={item}>
            <Link to={card.link} className="group block">
              <div className="glass-card p-6 relative overflow-hidden">
                <div className={`absolute -right-4 -top-4 w-24 h-24 rounded-2xl bg-gradient-to-br ${card.color} opacity-10 rotate-12 group-hover:scale-110 transition-transform`} />
                <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.color} flex items-center justify-center shadow-lg mb-4`}>
                  <card.icon className="w-6 h-6 text-white" />
                </div>
                <p className="text-sm text-gray-500 font-medium">{card.label}</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{card.value}</p>
                <div className="flex items-center gap-1 mt-3 text-xs text-gray-400 group-hover:text-indigo-500 transition-colors">
                  <span>查看详情</span>
                  <FiArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* 最近考试 + 快速入口 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 最近考试 */}
        <motion.div variants={item} className="lg:col-span-2">
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <FiClock className="w-5 h-5 text-indigo-500" /> 最近考试
              </h2>
              <Link to="/exams" className="text-sm text-indigo-500 hover:text-indigo-600 flex items-center gap-1">
                查看全部 <FiArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {recentExams.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <FiFileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>暂无考试</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentExams.map((exam, idx) => (
                  <Link key={exam.exam_id} to={`/exams/${exam.exam_id}`} className="group flex items-center gap-4 p-4 rounded-2xl hover:bg-gray-50 transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/20">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">{exam.title}</h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                        {exam.subject && <span className="tag tag-primary">{exam.subject}</span>}
                        <span>{exam.question_count} 题</span>
                        <span>{exam.duration} 分钟</span>
                      </div>
                    </div>
                    <FiArrowRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* 快速入口 */}
        <motion.div variants={item}>
          <div className="glass-card p-6">
            <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2 mb-6">
              <FiZap className="w-5 h-5 text-amber-500" /> 快速入口
            </h2>
            <div className="space-y-3">
              {[
                { label: '错题重练', desc: '巩固薄弱知识点', icon: FiTarget, link: '/wrong-questions', color: 'from-red-500 to-pink-500' },
                { label: '学习计划', desc: '查看今日任务', icon: FiClock, link: '/study-plan', color: 'from-blue-500 to-cyan-500' },
                { label: '成绩排名', desc: '查看班级排名', icon: FiAward, link: '/ranking', color: 'from-amber-500 to-orange-500' },
                { label: 'AI 助手', desc: '智能答疑解惑', icon: FiZap, link: '/ai-assistant', color: 'from-purple-500 to-indigo-500' },
              ].map((entry) => (
                <Link key={entry.label} to={entry.link} className="group flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${entry.color} flex items-center justify-center shadow-md`}>
                    <entry.icon className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-gray-800 group-hover:text-indigo-600 transition-colors">{entry.label}</p>
                    <p className="text-xs text-gray-400">{entry.desc}</p>
                  </div>
                  <FiArrowRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-500 group-hover:translate-x-1 transition-all" />
                </Link>
              ))}
            </div>
          </div>
        </motion.div>
      </div>

      {/* 学习提示 */}
      <motion.div variants={item} className="glass-card p-6 bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200/50">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 flex items-center justify-center shadow-lg flex-shrink-0">
            <FiTrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">学习小贴士</h3>
            <p className="text-sm text-gray-600 mt-1">
              每天坚持练习 30 分钟，定期复习错题本中的题目，成绩提升看得见！
              {stats?.total_wrong > 0 && ` 你有 ${stats.total_wrong} 道错题等待复习。`}
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
