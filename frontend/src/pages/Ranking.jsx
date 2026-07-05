import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiAward, FiTrendingUp } from 'react-icons/fi'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

export default function Ranking() {
  const [ranking, setRanking] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/exams/ranking')
      setRanking(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally { setLoading(false) }
  }

  const medalColor = (rank) => {
    if (rank === 1) return 'text-yellow-500'
    if (rank === 2) return 'text-gray-400'
    if (rank === 3) return 'text-orange-600'
    return 'text-gray-300'
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">成绩排名</h1>
      {loading ? <LoadingSpinner /> : ranking.length === 0 ? (
        <EmptyState title="暂无排名数据" description="还没有考试成绩记录" />
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">排名</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">姓名</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">班级</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">平均分</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">考试次数</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">最高分</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {ranking.map((r, idx) => (
                <motion.tr key={r.user_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: idx * 0.03 }}
                  className={r.rank <= 3 ? 'bg-yellow-50' : 'hover:bg-gray-50'}>
                  <td className="px-4 py-3">
                    <FiAward className={`w-5 h-5 inline ${medalColor(r.rank)}`} /> {r.rank}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">{r.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{r.class_name || '-'}</td>
                  <td className="px-4 py-3 font-bold text-primary-600">{r.avg_score}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{r.exam_count}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{r.max_score}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
