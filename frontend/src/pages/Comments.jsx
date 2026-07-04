import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiMessageCircle, FiUser, FiBook, FiCalendar, FiSearch } from 'react-icons/fi'
import api from '../services/api'

export default function Comments() {
  const [comments, setComments] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchComments()
  }, [])

  const fetchComments = async () => {
    try {
      const res = await api.get('/comments')
      setComments(res.data || [])
    } catch (err) {
      console.error('Failed to fetch comments:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredComments = comments.filter(c => {
    if (searchTerm && !c.content.includes(searchTerm)) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">教师批注</h1>
      </div>

      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text" value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="搜索批注内容..."
          className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
        />
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : filteredComments.length === 0 ? (
        <div className="text-center py-12">
          <FiMessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无批注</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredComments.map((comment, index) => (
            <motion.div
              key={comment.comment_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-rose-100 rounded-full flex items-center justify-center">
                    <FiUser className="w-5 h-5 text-rose-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">
                      教师批注 {comment.teacher_id?.slice(0, 8)}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {comment.exam_id ? `考试 ${comment.exam_id?.slice(0, 8)}` : ''}
                      {comment.question_id ? ` · 题目 ${comment.question_id?.slice(0, 8)}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-4 bg-gray-50 rounded-xl">
                <p className="text-gray-700">{comment.content}</p>
              </div>

              <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <FiCalendar className="w-4 h-4" />
                  <span>{new Date(comment.created_at).toLocaleString('zh-CN')}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
