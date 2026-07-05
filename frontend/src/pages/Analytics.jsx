import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  FiBarChart2, FiTrendingUp, FiTarget, FiActivity,
  FiBook, FiHeart, FiXCircle, FiAward
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
)

const StatCard = ({ icon: Icon, label, value, color }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white rounded-xl p-6 shadow-sm"
  >
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      </div>
      <div className={`${color} p-3 rounded-lg`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
)

export default function Analytics() {
  const [days, setDays] = useState(30)
  const [loading, setLoading] = useState(true)
  const [overview, setOverview] = useState(null)
  const [scoresData, setScoresData] = useState(null)
  const [difficulty, setDifficulty] = useState(null)
  const [knowledgePoints, setKnowledgePoints] = useState([])
  const [trend, setTrend] = useState([])

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days])

  const loadData = async () => {
    setLoading(true)
    try {
      const [ov, sc, di, kp, tr] = await Promise.allSettled([
        api.get('/stats/overview'),
        api.get('/stats/scores', { params: { days } }),
        api.get('/stats/difficulty'),
        api.get('/stats/knowledge-points'),
        api.get('/stats/trend', { params: { days } })
      ])
      if (ov.status === 'fulfilled') setOverview(ov.value.data)
      if (sc.status === 'fulfilled') setScoresData(sc.value.data)
      if (di.status === 'fulfilled') setDifficulty(di.value.data)
      if (kp.status === 'fulfilled') setKnowledgePoints(Array.isArray(kp.value.data) ? kp.value.data : [])
      if (tr.status === 'fulfilled') setTrend(Array.isArray(tr.value.data) ? tr.value.data : [])
    } catch (e) {
      // handled
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  // 分数分布 Bar
  const distribution = scoresData?.distribution || {}
  const distributionLabels = Object.keys(distribution)
  const scoreBarData = {
    labels: distributionLabels.length ? distributionLabels : ['0-60', '60-70', '70-80', '80-90', '90-100'],
    datasets: [
      {
        label: '人次',
        data: distributionLabels.length
          ? distributionLabels.map(k => distribution[k])
          : [0, 0, 0, 0, 0],
        backgroundColor: 'rgba(14, 165, 233, 0.7)',
        borderColor: 'rgba(14, 165, 233, 1)',
        borderWidth: 1,
        borderRadius: 6
      }
    ]
  }

  // 学习趋势 Line
  const trendLineData = {
    labels: trend.map(t => t.date),
    datasets: [
      {
        label: '平均分',
        data: trend.map(t => t.avg_score),
        borderColor: 'rgb(14, 165, 233)',
        backgroundColor: 'rgba(14, 165, 233, 0.2)',
        tension: 0.3,
        yAxisID: 'y'
      },
      {
        label: '考试次数',
        data: trend.map(t => t.exam_count),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.2)',
        tension: 0.3,
        yAxisID: 'y1'
      }
    ]
  }

  const trendOptions = {
    responsive: true,
    interaction: { mode: 'index', intersect: false },
    scales: {
      y: { type: 'linear', position: 'left', beginAtZero: true, title: { display: true, text: '平均分' } },
      y1: { type: 'linear', position: 'right', beginAtZero: true, grid: { drawOnChartArea: false }, title: { display: true, text: '次数' } }
    }
  }

  // 难度分布 Doughnut
  const difficultyData = {
    labels: ['简单', '中等', '困难'],
    datasets: [
      {
        data: [difficulty?.easy || 0, difficulty?.medium || 0, difficulty?.hard || 0],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(234, 179, 8, 0.8)',
          'rgba(239, 68, 68, 0.8)'
        ],
        borderColor: [
          'rgb(34, 197, 94)',
          'rgb(234, 179, 8)',
          'rgb(239, 68, 68)'
        ],
        borderWidth: 1
      }
    ]
  }

  // 知识点错题分布 Bar
  const kpLabels = knowledgePoints.map(k => k.name)
  const kpData = {
    labels: kpLabels,
    datasets: [
      {
        label: '错题数',
        data: knowledgePoints.map(k => k.count),
        backgroundColor: 'rgba(139, 92, 246, 0.7)',
        borderColor: 'rgba(139, 92, 246, 1)',
        borderWidth: 1,
        borderRadius: 6
      }
    ]
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">学习分析</h1>
        <div className="flex gap-2">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                days === d
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {d === 7 ? '近 7 天' : d === 30 ? '近 30 天' : '近 90 天'}
            </button>
          ))}
        </div>
      </div>

      {/* 概览卡片 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={FiBook} label="题目总数" value={overview?.total_questions ?? 0} color="bg-blue-500" />
        <StatCard icon={FiBarChart2} label="参加考试" value={overview?.total_exams ?? 0} color="bg-green-500" />
        <StatCard icon={FiHeart} label="我的收藏" value={overview?.total_favorites ?? 0} color="bg-pink-500" />
        <StatCard icon={FiXCircle} label="错题数量" value={overview?.total_wrong ?? 0} color="bg-red-500" />
        <StatCard icon={FiAward} label="平均分" value={overview?.avg_score != null ? Number(overview.avg_score).toFixed(1) : '--'} color="bg-yellow-500" />
        <StatCard icon={FiActivity} label="学习天数" value={overview?.study_days ?? 0} color="bg-purple-500" />
      </div>

      {/* 成绩概览 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-xl p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FiTrendingUp className="w-5 h-5 text-primary-600" /> 成绩概览
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="p-3 bg-primary-50 rounded-lg">
            <p className="text-xs text-gray-500">平均分</p>
            <p className="text-xl font-bold text-primary-700">
              {scoresData?.average != null ? Number(scoresData.average).toFixed(1) : '--'}
            </p>
          </div>
          <div className="p-3 bg-green-50 rounded-lg">
            <p className="text-xs text-gray-500">最高分</p>
            <p className="text-xl font-bold text-green-700">
              {scoresData?.max != null ? Number(scoresData.max).toFixed(1) : '--'}
            </p>
          </div>
          <div className="p-3 bg-red-50 rounded-lg">
            <p className="text-xs text-gray-500">最低分</p>
            <p className="text-xl font-bold text-red-700">
              {scoresData?.min != null ? Number(scoresData.min).toFixed(1) : '--'}
            </p>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg">
            <p className="text-xs text-gray-500">考试次数</p>
            <p className="text-xl font-bold text-blue-700">
              {scoresData?.count ?? 0}
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 分数分布 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FiBarChart2 className="w-5 h-5 text-primary-600" /> 分数分布
          </h2>
          {distributionLabels.length === 0 || Object.values(distribution || {}).every(v => !v) ? (
            <p className="text-center text-gray-400 py-12">暂无成绩数据</p>
          ) : (
            <Bar data={scoreBarData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
          )}
        </motion.div>

        {/* 难度分布 */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FiTarget className="w-5 h-5 text-primary-600" /> 难度分布
          </h2>
          {(!difficulty || (Number(difficulty.easy || 0) + Number(difficulty.medium || 0) + Number(difficulty.hard || 0)) === 0) ? (
            <p className="text-center text-gray-400 py-12">暂无难度数据</p>
          ) : (
            <div className="max-w-xs mx-auto">
              <Doughnut data={difficultyData} />
            </div>
          )}
        </motion.div>

        {/* 学习趋势 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm lg:col-span-2"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FiTrendingUp className="w-5 h-5 text-primary-600" /> 学习趋势（近 {days} 天）
          </h2>
          {trend.length === 0 ? (
            <p className="text-center text-gray-400 py-12">暂无趋势数据</p>
          ) : (
            <Line data={trendLineData} options={trendOptions} />
          )}
        </motion.div>

        {/* 知识点错题分布 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm lg:col-span-2"
        >
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FiActivity className="w-5 h-5 text-primary-600" /> 知识点错题分布
          </h2>
          {knowledgePoints.length === 0 ? (
            <p className="text-center text-gray-400 py-12">暂无错题分布数据</p>
          ) : (
            <Bar
              data={kpData}
              options={{
                responsive: true,
                indexAxis: 'y',
                plugins: { legend: { display: false } }
              }}
            />
          )}
        </motion.div>
      </div>
    </div>
  )
}
