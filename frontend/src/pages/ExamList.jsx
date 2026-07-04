import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiClock, FiFileText, FiUsers, FiPlay } from 'react-icons/fi'
import api from '../services/api'

const statusMap = {
  published: { label: '可参加', color: 'bg-green-100 text-green-700' },
  draft: { label: '未开始', color: 'bg-blue-100 text-blue-700' },
  archived: { label: '已归档', color: 'bg-gray-100 text-gray-500' },
}

export default function ExamList() {
  const [exams, setExams] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchExams()
  }, [])

  const fetchExams = async () => {
    try {
      const params = {}
      if (filter !== 'all') params.status = filter
      const res = await api.get('/exams', { params })
      setExams(res.data)
    } catch (err) {
      console.error('Failed to fetch exams:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setLoading(true)
    fetchExams()
  }, [filter])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">考试列表</h1>
      </div>

      <div className="flex gap-2">
        {['all', 'published', 'draft', 'archived'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-2xl text-sm font-medium transition-colors ${
              filter === status
                ? 'bg-rose-500 text-white'
                : 'bg-white text-gray-500 border border-gray-100 hover:bg-gray-50'
            }`}
          >
            {status === 'all' ? '全部' : (statusMap[status]?.label || status)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiClock className="w-6 h-6" />
          </div>
          加载中...
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiFileText className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-gray-400">暂无考试</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam, index) => (
            <motion.div
              key={exam.exam_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{exam.title}</h3>
                  <p className="text-sm text-gray-400 mt-1">{exam.description || '暂无描述'}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusMap[exam.status]?.color || 'bg-gray-100 text-gray-500'}`}>
                  {statusMap[exam.status]?.label || exam.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <FiClock className="w-4 h-4" />
                  {exam.duration || '--'}分钟
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <FiFileText className="w-4 h-4" />
                  {(exam.question_ids || []).length}题
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <FiUsers className="w-4 h-4" />
                  {exam.total_score || '--'}分
                </div>
              </div>

              {exam.start_time && (
                <div className="text-sm text-gray-400 mb-4">
                  {new Date(exam.start_time).toLocaleString('zh-CN')}
                  {exam.end_time && ` - ${new Date(exam.end_time).toLocaleString('zh-CN')}`}
                </div>
              )}

              <Link
                to={`/exams/${exam.exam_id}`}
                className="flex items-center justify-center gap-2 w-full py-3 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors font-medium"
              >
                <FiPlay className="w-4 h-4" />
                {exam.status === 'published' ? '开始考试' : '查看详情'}
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
