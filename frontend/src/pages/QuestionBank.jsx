import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiSearch, FiPlus, FiHeart, FiEdit2, FiTrash2, FiX } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'

const difficultyMap = {
  easy: { label: '简单', color: 'bg-emerald-50 text-emerald-600' },
  medium: { label: '中等', color: 'bg-amber-50 text-amber-600' },
  hard: { label: '困难', color: 'bg-rose-50 text-rose-600' },
}

const typeMap = {
  single_choice: '单选题',
  multiple_choice: '多选题',
  text: '问答题',
  code: '编程题',
}

const defaultForm = {
  type: 'single_choice',
  content: '',
  options: ['', '', '', ''],
  answer: '',
  analysis: '',
  knowledge_points: [],
  tags: [],
  difficulty: 'easy',
}

export default function QuestionBank() {
  const { user } = useAuthStore()
  const canManage = user?.role === 'teacher' || user?.role === 'admin'
  const [questions, setQuestions] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [favorites, setFavorites] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ ...defaultForm })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => { fetchQuestions(); fetchFavorites() }, [])

  const fetchQuestions = async () => {
    try {
      const params = { limit: 100 }
      if (searchTerm) params.keyword = searchTerm
      if (selectedDifficulty) params.difficulty = selectedDifficulty
      if (selectedType) params.type = selectedType
      const res = await api.get('/questions', { params })
      setQuestions(Array.isArray(res.data) ? res.data : [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const fetchFavorites = async () => {
    try {
      const res = await api.get('/favorites')
      setFavorites(new Set((res.data || []).map(f => f.question_id)))
    } catch (err) { console.error(err) }
  }

  const handleSearch = () => { setLoading(true); fetchQuestions() }

  const toggleFavorite = async (questionId) => {
    try {
      if (favorites.has(questionId)) {
        await api.delete(`/favorites/by-question/${questionId}`)
        setFavorites(prev => { const n = new Set(prev); n.delete(questionId); return n })
        toast.success('已取消收藏')
      } else {
        await api.post('/favorites', { question_id: questionId })
        setFavorites(prev => new Set(prev).add(questionId))
        toast.success('已收藏')
      }
    } catch (err) { toast.error(err.response?.data?.detail || '操作失败') }
  }

  const openCreate = () => { setEditId(null); setForm({ ...defaultForm }); setShowModal(true) }

  const openEdit = (q) => {
    setEditId(q.question_id)
    setForm({
      type: q.type || 'single_choice',
      content: q.content || '',
      options: q.options || ['', '', '', ''],
      answer: q.answer || '',
      analysis: q.analysis || '',
      knowledge_points: q.knowledge_points || [],
      tags: q.tags || [],
      difficulty: q.difficulty || 'easy',
    })
    setShowModal(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.content.trim()) { toast.error('请输入题目内容'); return }
    if (!form.answer.trim()) { toast.error('请输入正确答案'); return }
    setSubmitting(true)
    try {
      const payload = {
        ...form,
        options: form.type === 'text' ? null : form.options.filter(Boolean),
        knowledge_points: form.knowledge_points.filter(Boolean),
        tags: form.tags.filter(Boolean),
      }
      if (editId) {
        await api.put(`/questions/${editId}`, payload)
        toast.success('更新成功')
      } else {
        await api.post('/questions', payload)
        toast.success('添加成功')
      }
      setShowModal(false)
      setLoading(true)
      fetchQuestions()
    } catch (err) {
      toast.error(err.response?.data?.detail || '操作失败')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('确定要删除这道题目吗？')) return
    try {
      await api.delete(`/questions/${id}`)
      toast.success('删除成功')
      setQuestions(prev => prev.filter(q => q.question_id !== id))
    } catch (err) { toast.error(err.response?.data?.detail || '删除失败') }
  }

  const updateOption = (index, value) => {
    const options = [...form.options]
    options[index] = value
    setForm({ ...form, options })
  }

  const addTag = (field) => {
    const arr = [...form[field]]
    arr.push('')
    setForm({ ...form, [field]: arr })
  }

  const updateTag = (field, index, value) => {
    const arr = [...form[field]]
    arr[index] = value
    setForm({ ...form, [field]: arr })
  }

  const removeTag = (field, index) => {
    const arr = form[field].filter((_, i) => i !== index)
    setForm({ ...form, [field]: arr })
  }

  const filteredQuestions = questions.filter(q => {
    const matchSearch = !searchTerm ||
      q.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (q.tags || []).some(t => t.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchDifficulty = !selectedDifficulty || q.difficulty === selectedDifficulty
    const matchType = !selectedType || q.type === selectedType
    return matchSearch && matchDifficulty && matchType
  })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">题库</h1>
          <p className="text-sm text-gray-500 mt-0.5">共 {filteredQuestions.length} 道题目</p>
        </div>
        {canManage && (
          <button onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-all text-sm font-medium shadow-sm shadow-rose-200">
            <FiPlus className="w-4 h-4" /> 添加题目
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl p-3 border border-gray-100">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text" value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="搜索题目..."
              className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none text-sm"
            />
          </div>
          <select value={selectedDifficulty}
            onChange={(e) => { setSelectedDifficulty(e.target.value); setLoading(true); fetchQuestions() }}
            className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-700 outline-none focus:ring-2 focus:ring-rose-400">
            <option value="">所有难度</option>
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">困难</option>
          </select>
          <select value={selectedType}
            onChange={(e) => { setSelectedType(e.target.value); setLoading(true); fetchQuestions() }}
            className="px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-700 outline-none focus:ring-2 focus:ring-rose-400">
            <option value="">所有题型</option>
            <option value="single_choice">单选题</option>
            <option value="multiple_choice">多选题</option>
            <option value="text">问答题</option>
            <option value="code">编程题</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <FiSearch className="w-6 h-6 text-gray-400" />
          </div>
          <p className="text-gray-500">没有找到匹配的题目</p>
          {canManage && (
            <button onClick={openCreate} className="mt-3 text-sm text-rose-500 hover:text-rose-600 font-medium">
              添加第一道题目
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((q, index) => (
            <motion.div
              key={q.question_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03 }}
              className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${difficultyMap[q.difficulty]?.color || 'bg-gray-100 text-gray-600'}`}>
                      {difficultyMap[q.difficulty]?.label || q.difficulty}
                    </span>
                    <span className="px-2.5 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs">
                      {typeMap[q.type] || q.type}
                    </span>
                  </div>
                  <h3 className="text-base font-medium text-gray-900 leading-relaxed">{q.content}</h3>
                  {q.options && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 mt-3">
                      {q.options.map((opt, i) => (
                        <div key={i} className={`flex items-center gap-2 text-sm px-3 py-1.5 rounded-lg ${
                          String.fromCharCode(65 + i) === q.answer
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'text-gray-500'
                        }`}>
                          <span className="font-medium">{String.fromCharCode(65 + i)}.</span> {opt}
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 mt-3">
                    {(q.tags || []).map((tag) => (
                      <span key={tag} className="px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full text-xs">{tag}</span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                  <button onClick={() => toggleFavorite(q.question_id)}
                    className={`p-2 rounded-xl transition-colors ${
                      favorites.has(q.question_id) ? 'text-rose-500 bg-rose-50' : 'text-gray-400 hover:text-rose-400 hover:bg-rose-50'
                    }`}>
                    <FiHeart className={`w-4 h-4 ${favorites.has(q.question_id) ? 'fill-current' : ''}`} />
                  </button>
                  {canManage && (
                    <>
                      <button onClick={() => openEdit(q)}
                        className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-xl transition-colors">
                        <FiEdit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(q.question_id)}
                        className="p-2 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors">
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-16 overflow-y-auto"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-3xl shadow-xl w-full max-w-lg overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">{editId ? '编辑题目' : '添加题目'}</h2>
                <button onClick={() => setShowModal(false)} className="p-2 rounded-xl hover:bg-gray-100">
                  <FiX className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">题型</label>
                    <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400">
                      <option value="single_choice">单选题</option>
                      <option value="multiple_choice">多选题</option>
                      <option value="text">问答题</option>
                      <option value="code">编程题</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">难度</label>
                    <select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                      className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400">
                      <option value="easy">简单</option>
                      <option value="medium">中等</option>
                      <option value="hard">困难</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">题目内容</label>
                  <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
                    rows={3} placeholder="请输入题目内容..."
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400 resize-none" />
                </div>

                {form.type !== 'text' && (
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1.5">选项</label>
                    <div className="space-y-2">
                      {form.options.map((opt, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="text-xs font-medium text-gray-500 w-5">{String.fromCharCode(65 + i)}.</span>
                          <input value={opt} onChange={(e) => updateOption(i, e.target.value)}
                            placeholder={`选项 ${String.fromCharCode(65 + i)}`}
                            className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    {form.type === 'single_choice' ? '正确答案（选项字母）' :
                     form.type === 'multiple_choice' ? '正确答案（选项字母，如 AB）' : '参考答案'}
                  </label>
                  <input value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })}
                    placeholder={form.type === 'single_choice' ? '例如: A' : '输入答案'}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">解析（可选）</label>
                  <textarea value={form.analysis} onChange={(e) => setForm({ ...form, analysis: e.target.value })}
                    rows={2} placeholder="题目解析..."
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400 resize-none" />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">标签</label>
                  <div className="space-y-1.5">
                    {form.tags.map((tag, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input value={tag} onChange={(e) => updateTag('tags', i, e.target.value)} placeholder="输入标签"
                          className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400" />
                        <button type="button" onClick={() => removeTag('tags', i)}
                          className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg"><FiX className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                    <button type="button" onClick={() => addTag('tags')}
                      className="text-xs text-rose-500 hover:text-rose-600 font-medium">+ 添加标签</button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">知识点（可选）</label>
                  <div className="space-y-1.5">
                    {form.knowledge_points.map((kp, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input value={kp} onChange={(e) => updateTag('knowledge_points', i, e.target.value)} placeholder="输入知识点"
                          className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-rose-400" />
                        <button type="button" onClick={() => removeTag('knowledge_points', i)}
                          className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg"><FiX className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                    <button type="button" onClick={() => addTag('knowledge_points')}
                      className="text-xs text-rose-500 hover:text-rose-600 font-medium">+ 添加知识点</button>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowModal(false)}
                    className="flex-1 py-2.5 border border-gray-200 rounded-2xl text-sm text-gray-600 hover:bg-gray-50 transition-colors">
                    取消
                  </button>
                  <button type="submit" disabled={submitting}
                    className="flex-1 py-2.5 bg-rose-500 text-white rounded-2xl text-sm font-medium hover:bg-rose-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                    {submitting ? '提交中...' : editId ? '保存修改' : '添加题目'}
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
