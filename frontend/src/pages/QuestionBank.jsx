import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  FiSearch, FiHeart, FiEdit2, FiTrash2, FiPlus, FiTag
} from 'react-icons/fi'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

const typeLabel = {
  single_choice: '单选题',
  multiple_choice: '多选题',
  fill_blank: '填空题',
  text: '主观题',
  code: '编程题'
}

const difficultyLabel = {
  easy: '简单',
  medium: '中等',
  hard: '困难'
}

const difficultyColor = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  hard: 'bg-red-100 text-red-700'
}

export default function QuestionBank() {
  const { user } = useAuthStore()
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'

  const [questions, setQuestions] = useState([])
  const [favIds, setFavIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [type, setType] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [subject, setSubject] = useState('')
  const [subjects, setSubjects] = useState([])

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [formData, setFormData] = useState({
    type: 'single_choice',
    content: '',
    options: ['', '', '', ''],
    answer: '',
    analysis: '',
    knowledge_points: '',
    tags: '',
    difficulty: 'easy',
    subject: ''
  })

  useEffect(() => {
    loadFavorites()
    loadSubjects()
  }, [])

  useEffect(() => {
    loadQuestions()
  }, [keyword, type, difficulty, subject])

  const loadSubjects = async () => {
    try {
      const res = await api.get('/questions/subjects')
      setSubjects(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      // ignore
    }
  }

  const loadQuestions = async () => {
    setLoading(true)
    try {
      const params = {}
      if (keyword) params.keyword = keyword
      if (type) params.type = type
      if (difficulty) params.difficulty = difficulty
      if (subject) params.subject = subject
      const res = await api.get('/questions/', { params })
      setQuestions(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      // handled
    } finally {
      setLoading(false)
    }
  }

  const loadFavorites = async () => {
    try {
      const res = await api.get('/favorites/')
      const ids = new Set((res.data || []).map(f => f.question_id))
      setFavIds(ids)
    } catch (e) {}
  }

  const toggleFavorite = async (q) => {
    if (favIds.has(q.question_id)) {
      try {
        await api.delete(`/favorites/by-question/${q.question_id}`)
        const s = new Set(favIds)
        s.delete(q.question_id)
        setFavIds(s)
        toast.success('已取消收藏')
      } catch (e) {}
    } else {
      try {
        await api.post('/favorites/', { question_id: q.question_id })
        const s = new Set(favIds)
        s.add(q.question_id)
        setFavIds(s)
        toast.success('已收藏')
      } catch (e) {}
    }
  }

  const openCreate = () => {
    setEditing(null)
    setFormData({
      type: 'single_choice',
      content: '',
      options: ['', '', '', ''],
      answer: '',
      analysis: '',
      knowledge_points: '',
      tags: '',
      difficulty: 'easy',
      subject: ''
    })
    setShowForm(true)
  }

  const openEdit = (q) => {
    setEditing(q)
    setFormData({
      type: q.type || 'single_choice',
      content: q.content || '',
      options: q.options && q.options.length ? q.options : ['', '', '', ''],
      answer: q.answer || '',
      analysis: q.analysis || '',
      knowledge_points: (q.knowledge_points || []).join(','),
      tags: (q.tags || []).join(','),
      difficulty: q.difficulty || 'easy',
      subject: q.subject || ''
    })
    setShowForm(true)
  }

  const submitForm = async (e) => {
    e.preventDefault()
    const payload = {
      type: formData.type,
      content: formData.content,
      options: ['single_choice', 'multiple_choice'].includes(formData.type) ? formData.options.filter(Boolean) : [],
      answer: formData.answer,
      analysis: formData.analysis,
      knowledge_points: formData.knowledge_points.split(',').map(s => s.trim()).filter(Boolean),
      tags: formData.tags.split(',').map(s => s.trim()).filter(Boolean),
      difficulty: formData.difficulty,
      subject: formData.subject
    }
    try {
      if (editing) {
        await api.put(`/questions/${editing.question_id}`, payload)
        toast.success('更新成功')
      } else {
        await api.post('/questions/', payload)
        toast.success('创建成功')
      }
      setShowForm(false)
      loadQuestions()
    } catch (e) {}
  }

  const deleteQuestion = async (q) => {
    if (!window.confirm('确定要删除这道题目吗？')) return
    try {
      await api.delete(`/questions/${q.question_id}`)
      toast.success('已删除')
      setQuestions(prev => prev.filter(x => x.question_id !== q.question_id))
    } catch (e) {}
  }

  const handleDownloadTemplate = async () => {
    try {
      const res = await api.get('/questions/import/template', { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = '题目导入模板.xlsx'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('模板下载成功')
    } catch (e) {
      toast.error('下载失败')
    }
  }

  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const formData = new FormData()
    formData.append('file', file)
    const tid = toast.loading('正在导入...')
    try {
      const res = await api.post('/questions/import/excel', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.dismiss(tid)
      toast.success(res.data?.message || '导入成功')
      if (res.data?.errors?.length) {
        toast.error(`部分行失败: ${res.data.errors.slice(0, 3).join('; ')}`, { duration: 5000 })
      }
      loadQuestions()
    } catch (err) {
      toast.dismiss(tid)
      toast.error(err.response?.data?.detail || '导入失败')
    }
    e.target.value = ''
  }

  const handleExport = async (format) => {
    try {
      const res = await api.get(`/questions/export/${format}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = format === 'excel' ? '题库导出.xlsx' : '题库导出.docx'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('导出成功')
    } catch (e) {
      toast.error('导出失败')
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-gray-900">题库</h1>
        {isTeacher && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadTemplate}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
              title="下载导入模板"
            >
              📥 模板
            </button>
            <label className="flex items-center gap-2 px-3 py-2 bg-white border border-indigo-300 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors text-sm cursor-pointer">
              📤 导入 Excel
              <input type="file" accept=".xlsx,.xls" onChange={handleImportExcel} className="hidden" />
            </label>
            <button
              onClick={() => handleExport('excel')}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-green-300 text-green-600 rounded-lg hover:bg-green-50 transition-colors text-sm"
            >
              📊 导出 Excel
            </button>
            <button
              onClick={() => handleExport('word')}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-blue-300 text-blue-600 rounded-lg hover:bg-blue-50 transition-colors text-sm"
            >
              📄 导出 Word
            </button>
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <FiPlus className="w-4 h-4" /> 添加题目
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索题目..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="">全部题型</option>
          <option value="single_choice">单选题</option>
          <option value="multiple_choice">多选题</option>
          <option value="fill_blank">填空题</option>
          <option value="text">主观题</option>
          <option value="code">编程题</option>
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="">全部难度</option>
          <option value="easy">简单</option>
          <option value="medium">中等</option>
          <option value="hard">困难</option>
        </select>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="">全部科目</option>
          {subjects.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : questions.length === 0 ? (
        <EmptyState title="暂无题目" description="还没有添加题目" />
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <motion.div
              key={q.question_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.02 }}
              className="bg-white rounded-lg shadow p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 text-xs bg-primary-50 text-primary-700 rounded">
                      {typeLabel[q.type] || q.type}
                    </span>
                    <span className={`px-2 py-0.5 text-xs rounded ${difficultyColor[q.difficulty] || 'bg-gray-100 text-gray-700'}`}>
                      {difficultyLabel[q.difficulty] || q.difficulty}
                    </span>
                    {(q.knowledge_points || []).map(kp => (
                      <span key={kp} className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded flex items-center gap-1">
                        <FiTag className="w-3 h-3" /> {kp}
                      </span>
                    ))}
                  </div>
                  <p className="text-gray-900 whitespace-pre-wrap">{q.content}</p>
                  {q.options && q.options.length > 0 && (
                    <div className="mt-2 space-y-1 text-sm text-gray-600">
                      {q.options.map((opt, i) => (
                        <div key={i}>{String.fromCharCode(65 + i)}. {opt}</div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => toggleFavorite(q)}
                    className={`p-2 rounded-lg border transition-colors ${
                      favIds.has(q.question_id)
                        ? 'bg-pink-50 border-pink-200 text-pink-600'
                        : 'border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}
                    title={favIds.has(q.question_id) ? '取消收藏' : '收藏'}
                  >
                    <FiHeart className={`w-4 h-4 ${favIds.has(q.question_id) ? 'fill-current' : ''}`} />
                  </button>
                  {isTeacher && (
                    <>
                      <button
                        onClick={() => openEdit(q)}
                        className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
                        title="编辑"
                      >
                        <FiEdit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteQuestion(q)}
                        className="p-2 rounded-lg border border-red-200 text-red-500 hover:bg-red-50"
                        title="删除"
                      >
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

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <form onSubmit={submitForm} className="p-6 space-y-4">
              <h2 className="text-xl font-bold">{editing ? '编辑题目' : '添加题目'}</h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">题型</label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="single_choice">单选题</option>
                    <option value="multiple_choice">多选题</option>
                    <option value="fill_blank">填空题</option>
                    <option value="text">主观题</option>
                    <option value="code">编程题</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">难度</label>
                  <select
                    value={formData.difficulty}
                    onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    <option value="easy">简单</option>
                    <option value="medium">中等</option>
                    <option value="hard">困难</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">题目内容</label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  rows={3}
                  required
                />
              </div>

              {['single_choice', 'multiple_choice'].includes(formData.type) && (
                <div>
                  <label className="block text-sm text-gray-700 mb-1">选项</label>
                  {formData.options.map((opt, i) => (
                    <input
                      key={i}
                      value={opt}
                      onChange={(e) => {
                        const arr = [...formData.options]
                        arr[i] = e.target.value
                        setFormData({ ...formData, options: arr })
                      }}
                      placeholder={`选项 ${String.fromCharCode(65 + i)}`}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-2"
                    />
                  ))}
                </div>
              )}

              <div>
                <label className="block text-sm text-gray-700 mb-1">答案</label>
                <input
                  value={formData.answer}
                  onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="单选如：A；多选如：A,B"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">解析</label>
                <textarea
                  value={formData.analysis}
                  onChange={(e) => setFormData({ ...formData, analysis: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">知识点（逗号分隔）</label>
                  <input
                    value={formData.knowledge_points}
                    onChange={(e) => setFormData({ ...formData, knowledge_points: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">标签（逗号分隔）</label>
                  <input
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">科目</label>
                <input
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  保存
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
