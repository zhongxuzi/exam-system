import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiClock, FiFileText, FiAward, FiPlus, FiPlayCircle } from 'react-icons/fi'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import toast from 'react-hot-toast'

const statusLabel = {
  draft: '草稿',
  published: '进行中',
  archived: '已归档'
}

const statusColor = {
  draft: 'bg-gray-100 text-gray-600',
  published: 'bg-green-100 text-green-700',
  archived: 'bg-yellow-100 text-yellow-700'
}

export default function ExamList() {
  const { user } = useAuthStore()
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    load()
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/exams')
      setExams(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">考试列表</h1>
        {isTeacher && (
          <button
            onClick={() => toast('创建考试功能开发中')}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <FiPlus className="w-4 h-4" /> 创建考试
          </button>
        )}
      </div>

      {loading ? (
        <div className="text-gray-500">加载中...</div>
      ) : exams.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-10 text-center text-gray-400">暂无考试</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exams.map((exam, idx) => (
            <motion.div
              key={exam.exam_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className="bg-white rounded-lg shadow p-5 flex flex-col"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-lg font-semibold text-gray-900 flex-1 pr-2">{exam.title}</h3>
                <span className={`px-2 py-0.5 text-xs rounded ${statusColor[exam.status] || 'bg-gray-100 text-gray-600'}`}>
                  {statusLabel[exam.status] || exam.status}
                </span>
              </div>
              <p className="text-sm text-gray-500 mb-4 flex-1 line-clamp-2">
                {exam.description || '暂无描述'}
              </p>
              <div className="grid grid-cols-3 gap-2 text-sm text-gray-600 mb-4">
                <div className="flex items-center gap-1">
                  <FiClock className="w-4 h-4" /> {exam.duration}分
                </div>
                <div className="flex items-center gap-1">
                  <FiFileText className="w-4 h-4" /> {exam.question_count}题
                </div>
                <div className="flex items-center gap-1">
                  <FiAward className="w-4 h-4" /> {exam.total_score}分
                </div>
              </div>
              <Link
                to={`/exams/${exam.exam_id}`}
                className="flex items-center justify-center gap-2 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <FiPlayCircle className="w-4 h-4" /> 开始考试
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
