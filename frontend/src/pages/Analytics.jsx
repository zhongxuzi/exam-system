import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiBarChart2, FiTrendingUp, FiTarget, FiActivity } from 'react-icons/fi'

// Simple chart components using CSS bars (no external import needed)
const BarChart = ({ data, label, color = 'bg-primary-500' }) => {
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

const StatCard = ({ icon: Icon, label, value, color, trend }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white rounded-xl p-6 shadow-sm"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        {trend && (
          <p className={`text-xs mt-1 ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}% 较上周
          </p>
        )}
      </div>
      <div className={`${color} p-3 rounded-lg`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
)

export default function Analytics() {
  const [period, setPeriod] = useState('week')
  const [stats, setStats] = useState({
    totalExams: 15,
    avgScore: 82.5,
    studyHours: 48,
    completionRate: 76
  })

  const scoreDistribution = [
    { label: '90-100', value: 5 },
    { label: '80-89', value: 8 },
    { label: '70-79', value: 4 },
    { label: '60-69', value: 3 },
    { label: '<60', value: 2 }
  ]

  const difficultyStats = [
    { label: '简单', value: 45, color: 'bg-green-500' },
    { label: '中等', value: 32, color: 'bg-yellow-500' },
    { label: '困难', value: 18, color: 'bg-red-500' }
  ]

  const weeklyTrend = [
    { label: '周一', value: 78 },
    { label: '周二', value: 82 },
    { label: '周三', value: 85 },
    { label: '周四', value: 80 },
    { label: '周五', value: 88 },
    { label: '周六', value: 92 },
    { label: '周日', value: 85 }
  ]

  const knowledgeStats = [
    { label: '函数与导数', value: 85, mastery: 85 },
    { label: '三角函数', value: 72, mastery: 72 },
    { label: '数列', value: 68, mastery: 68 },
    { label: '立体几何', value: 90, mastery: 90 },
    { label: '概率统计', value: 55, mastery: 55 },
    { label: '解析几何', value: 45, mastery: 45 }
  ]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习分析</h1>
        <div className="flex gap-2">
          {['week', 'month', 'year'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                period === p
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100'
              }`}
            >
              {p === 'week' ? '本周' : p === 'month' ? '本月' : '本年'}
            </button>
          ))}
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={FiBarChart2} label="完成考试" value={stats.totalExams} color="bg-blue-500" trend={12} />
        <StatCard icon={FiTrendingUp} label="平均分" value={stats.avgScore} color="bg-green-500" trend={5} />
        <StatCard icon={FiActivity} label="学习时长(h)" value={stats.studyHours} color="bg-purple-500" trend={-3} />
        <StatCard icon={FiTarget} label="完成率" value={`${stats.completionRate}%`} color="bg-orange-500" trend={8} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 成绩分布 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4">成绩分布</h2>
          <BarChart data={scoreDistribution} label="分数段统计" color="bg-blue-500" />
        </motion.div>

        {/* 难度分析 */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4">难度分析</h2>
          <BarChart data={difficultyStats} label="各难度错题数" color="bg-yellow-500" />
        </motion.div>

        {/* 每周趋势 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4">每周得分趋势</h2>
          <div className="flex items-end gap-2 h-40">
            {weeklyTrend.map((day, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${day.value}%` }}
                  transition={{ delay: i * 0.1, duration: 0.5 }}
                  className="w-full bg-primary-500 rounded-t-lg"
                  style={{ height: `${day.value}%`, maxHeight: '160px' }}
                />
                <span className="text-xs text-gray-500">{day.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 知识点掌握 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4">知识点掌握度</h2>
          <div className="space-y-3">
            {knowledgeStats.map((item, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-700">{item.label}</span>
                  <span className={`font-medium ${
                    item.mastery >= 80 ? 'text-green-600' :
                    item.mastery >= 60 ? 'text-yellow-600' : 'text-red-600'
                  }`}>{item.mastery}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.mastery}%` }}
                    transition={{ delay: i * 0.1 }}
                    className={`h-full rounded-full ${
                      item.mastery >= 80 ? 'bg-green-500' :
                      item.mastery >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
