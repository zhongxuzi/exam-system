import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiMessageCircle, FiUser, FiCalendar, FiPlus,
  FiSearch, FiTrash, FiX, FiEdit
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

const TYPE_META = {
  encouragement: { label: '鼓励', bg: 'bg-green-100', text: 'text-green-700' },
  suggestion: { label: '建议', bg: 'bg-blue-100', text: 'text-blue-700' },
  correction: { label: '纠正', bg: 'bg-red-100', text: 'text-red-700' },
  general: { label: '一般', bg: 'bg-gray-100', text: 'text-gray-700' }
}

const formatDate = (s) => {
  if (!s) return ''
  try {
    return new Date(s).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return s
  }
}

export default function Comments() {
  const { user } = useAuthStore()
  const canEdit = user?.role === 'teacher' || user?.role === 'admin'

  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [keyword, setKeyword] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    user_id: '',
    content: '',
    type: 'suggestion',
    exam_id: '',
    question_id: ''
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadComments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, keyword])

  const loadComments = async () => {
    setLoading(true)
    try {
      const params = {}
      if (filter !== 'all') params.type = filter
      if (keyword) params.keyword = keyword
      const res = await api.get('/comments/', { params })
      const data = Array.isArray(res.data) ? res.data : []
      setComments(data)
      // 标记所有未读批注为已读
      data.forEach(c => {
        if (!c.is_read) {
          api.put(`/comments/${c.comment_id}/read`).catch(() => {})
        }
      })
    } catch (e) {
      // handled
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.user_id || !form.content.trim()) {
      toast.error('请填写学生 ID 和批注内容')
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        user_id: String(form.user_id),
        content: form.content.trim(),
        type: form.type
      }
      if (form.exam_id) payload.exam_id = String(form.exam_id)
      if (form.question_id) payload.question_id = String(form.question_id)
      await api.post('/comments/', payload)
      toast.success('批注已发布')
      setShowForm(false)
      setForm({ user_id: '', content: '', type: 'suggestion', exam_id: '', question_id: '' })
      loadComments()
    } catch (e) {
      // 拦截器已处理
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('确定要删除该批注吗？')) return
    try {
      await api.delete(`/comments/${id}`)
      toast.success('已删除')
      setComments(prev => prev.filter(c => c.comment_id !== id))
    } catch (e) {
      // 拦截器已处理
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">教师批注</h1>
        {canEdit && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            新增批注
          </button>
        )}
      </div>

      {/* 搜索与筛选 */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索批注内容..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'encouragement', 'suggestion', 'correction', 'general'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                filter === f
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {f === 'all' ? '全部' : TYPE_META[f].label}
            </button>
          ))}
        </div>
      </div>

      {/* 列表 */}
      {loading ? (
        <LoadingSpinner />
      ) : comments.length === 0 ? (
        <EmptyState title="暂无批注" description="教师批注会显示在这里" />
      ) : (
        <div className="space-y-4">
          {comments.map((comment, index) => {
            const meta = TYPE_META[comment.type] || TYPE_META.general
            return (
              <motion.div
                key={comment.comment_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                      <FiUser className="w-5 h-5 text-primary-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">
                        {comment.teacher_name || '教师'}
                      </h3>
                      <p className="text-sm text-gray-500">
                        给 {comment.student_name || `学生#${comment.user_id}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${meta.bg} ${meta.text}`}>
                      {meta.label}
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => handleDelete(comment.comment_id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        title="删除"
                      >
                        <FiTrash className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                </div>

                <div className="mt-4 flex items-center gap-3 text-sm text-gray-500 flex-wrap">
                  {comment.exam_id != null && (
                    <span className="flex items-center gap-1">
                      <FiEdit className="w-4 h-4" /> 考试#{comment.exam_id}
                    </span>
                  )}
                  {comment.question_id != null && (
                    <span>· 题目#{comment.question_id}</span>
                  )}
                  <span className="flex items-center gap-1 ml-auto">
                    <FiCalendar className="w-4 h-4" />
                    {formatDate(comment.created_at)}
                  </span>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* 新增批注弹窗 */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl shadow-lg max-w-lg w-full"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold">新增批注</h3>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                  <FiX className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">学生 ID *</label>
                  <input
                    type="text"
                    value={form.user_id}
                    onChange={(e) => setForm(prev => ({ ...prev, user_id: e.target.value }))}
                    placeholder="填写学生 ID"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">考试 ID</label>
                    <input
                      type="text"
                      value={form.exam_id}
                      onChange={(e) => setForm(prev => ({ ...prev, exam_id: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">题目 ID</label>
                    <input
                      type="text"
                      value={form.question_id}
                      onChange={(e) => setForm(prev => ({ ...prev, question_id: e.target.value }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">类型</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  >
                    <option value="encouragement">鼓励</option>
                    <option value="suggestion">建议</option>
                    <option value="correction">纠正</option>
                    <option value="general">一般</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">批注内容 *</label>
                  <textarea
                    value={form.content}
                    onChange={(e) => setForm(prev => ({ ...prev, content: e.target.value }))}
                    rows={4}
                    placeholder="请输入批注..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                    required
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                  >
                    {submitting ? '提交中...' : '发布'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
