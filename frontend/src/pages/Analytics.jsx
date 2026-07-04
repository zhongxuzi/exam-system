import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiBarChart2, FiTrendingUp, FiTarget, FiActivity } from 'react-icons/fi'
import api from '../services/api'

const BarChart = ({ data, label, color = 'bg-rose-500' }) => {
  const max = Math.max(...data.map(d => d.value), 1)
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-medium text-gray-700">{label}</h4>
      {data.map((item, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-gray-500 w-16 truncate">{item.label}</span>
          <div className="flex-1 h-6 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${(item.value / max) * 100}%` }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className={`h-full ${color} rounded-full`}
            />
          </div>
          <span className="text-xs font-medium text-gray-700 w-10 text-right">{item.value}</span>
        </div>
      ))}
    </div>
  )
}

const StatCard = ({ icon: Icon, label, value, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      </div>
      <div className={`${color} p-3 rounded-2xl`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
)

export default function Analytics() {
  const [period, setPeriod] = useState('week')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalExams: 0,
    avgScore: 0,
    totalQuestions: 0,
    completionRate: 0
  })
  const [scoreDistribution, setScoreDistribution] = useState([])
  const [difficultyStats, setDifficultyStats] = useState([])
  const [weeklyTrend, setWeeklyTrend] = useState([])
  const [knowledgeStats, setKnowledgeStats] = useState([])

  useEffect(() => {
    fetchData()
  }, [period])

  const fetchData = async () => {
    setLoading(true)
    try {
      const days = period === 'week' ? 7 : period === 'month' ? 30 : 365
      const [overviewRes, scoresRes, diffRes, trendRes, kpRes] = await Promise.all([
        api.get('/stats/overview'),
        api.get('/stats/scores', { params: { days } }),
        api.get('/stats/difficulty'),
        api.get('/stats/trend', { params: { days } }),
        api.get('/knowledge-points'),
      ])

      const ov = overviewRes.data
      const sc = scoresRes.data

      setStats({
        totalExams: sc.count || 0,
        avgScore: sc.average || 0,
        totalQuestions: ov.total_questions || 0,
        completionRate: ov.total_questions > 0 ? Math.round((ov.total_exams || 0) / Math.max(1, ov.total_questions) * 100) : 0
      })

      const scores = sc.scores || []
      if (scores.length > 0) {
        const buckets = { '90-100': 0, '80-89': 0, '70-79': 0, '60-69': 0, '<60': 0 }
        scores.forEach(s => {
          if (s.score >= 90) buckets['90-100']++
          else if (s.score >= 80) buckets['80-89']++
          else if (s.score >= 70) buckets['70-79']++
          else if (s.score >= 60) buckets['60-69']++
          else buckets['<60']++
        })
        setScoreDistribution(Object.entries(buckets).map(([label, value]) => ({ label, value })))
      } else {
        setScoreDistribution([
          { label: '90-100', value: 0 }, { label: '80-89', value: 0 },
          { label: '70-79', value: 0 }, { label: '60-69', value: 0 }, { label: '<60', value: 0 }
        ])
      }

      const diff = diffRes.data
      setDifficultyStats([
        { label: '简单', value: diff.easy || 0, color: 'bg-green-500' },
        { label: '中等', value: diff.medium || 0, color: 'bg-yellow-500' },
        { label: '困难', value: diff.hard || 0, color: 'bg-red-500' }
      ])

      const trend = trendRes.data || []
      const dayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
      if (trend.length > 0) {
        setWeeklyTrend(trend.slice(0, 7).map((t, i) => ({
          label: dayNames[i % 7],
          value: t.avg_score || 0
        })))
      } else {
        setWeeklyTrend(dayNames.map(d => ({ label: d, value: 0 })))
      }

      const kps = kpRes.data || []
      setKnowledgeStats(kps.slice(0, 6).map(kp => ({
        label: kp.name,
        value: kp.question_count || 0,
        mastery: Math.round(kp.mastery_level || 0)
      })))
    } catch (err) {
      console.error('Failed to fetch analytics:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习分析</h1>
        <div className="flex gap-2">
          {['week', 'month', 'year'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-2xl text-sm transition-colors ${
                period === p ? 'bg-rose-500 text-white' : 'bg-white text-gray-600 border border-gray-100 hover:bg-gray-50'
              }`}
            >
              {p === 'week' ? '本周' : p === 'month' ? '本月' : '本年'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={FiBarChart2} label="完成考试" value={stats.totalExams} color="bg-blue-500" />
            <StatCard icon={FiTrendingUp} label="平均分" value={stats.avgScore} color="bg-green-500" />
            <StatCard icon={FiActivity} label="题目总数" value={stats.totalQuestions} color="bg-purple-500" />
            <StatCard icon={FiTarget} label="参与率" value={`${stats.completionRate}%`} color="bg-orange-500" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">成绩分布</h2>
              <BarChart data={scoreDistribution} label="分数段统计" color="bg-blue-500" />
            </motion.div>

            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">难度分析</h2>
              <BarChart data={difficultyStats} label="各难度错题数" color="bg-yellow-500" />
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">得分趋势</h2>
              <div className="flex items-end gap-2 h-40">
                {weeklyTrend.map((day, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.min(day.value, 100)}%` }}
                      transition={{ delay: i * 0.1, duration: 0.5 }}
                      className="w-full bg-rose-400 rounded-t-xl"
                      style={{ height: `${Math.min(day.value, 100)}%`, maxHeight: '160px' }}
                    />
                    <span className="text-xs text-gray-500">{day.label}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">知识点掌握度</h2>
              <div className="space-y-3">
                {knowledgeStats.map((item, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">{item.label}</span>
                      <span className={`font-medium ${
                        item.mastery >= 80 ? 'text-emerald-600' : item.mastery >= 60 ? 'text-amber-600' : 'text-rose-500'
                      }`}>{item.mastery}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${item.mastery}%` }}
                        transition={{ delay: i * 0.1 }}
                        className={`h-full rounded-full ${
                          item.mastery >= 80 ? 'bg-emerald-400' : item.mastery >= 60 ? 'bg-amber-400' : 'bg-rose-400'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </div>
  )
}
