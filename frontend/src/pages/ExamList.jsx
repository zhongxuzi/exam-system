import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiClock, FiFileText, FiAward, FiPlus, FiPlayCircle } from 'react-icons/fi'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

const statusLabel = {
  draft: '草稿',
  published: '已发布',
  archived: '已归档'
}

const statusColor = {
  draft: 'bg-gray-100 text-gray-600',
  published: 'bg-green-100 text-green-700',
  archived: 'bg-gray-100 text-gray-500'
}

export default function ExamList() {
  const { user } = useAuthStore()
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin'
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [subject, setSubject] = useState('')
  const [subjects, setSubjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [allQuestions, setAllQuestions] = useState([])
  const [selectedQids, setSelectedQids] = useState([])
  const [form, setForm] = useState({
    title: '',
    subject: '',
    description: '',
    duration: 60,
    total_score: 100,
    start_time: '',
    end_time: ''
  })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    load()
    loadSubjects()
  }, [])

  useEffect(() => {
    load()
  }, [subject])

  const loadSubjects = async () => {
    try {
      const res = await api.get('/questions/subjects')
      setSubjects(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      // ignore
    }
  }

  const load = async () => {
    setLoading(true)
    try {
      const params = {}
      if (subject) params.subject = subject
      const res = await api.get('/exams/', { params })
      setExams(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally {
      setLoading(false)
    }
  }

  const loadQuestions = async () => {
    try {
      const res = await api.get('/questions/')
      setAllQuestions(Array.isArray(res.data) ? res.data : [])
    } catch (e) {}
  }

  const openCreate = () => {
    setForm({ title: '', description: '', duration: 60, total_score: 100, start_time: '', end_time: '' })
    setSelectedQids([])
    loadQuestions()
    setShowForm(true)
  }

  const toggleQuestion = (qid) => {
    setSelectedQids(prev => prev.includes(qid) ? prev.filter(id => id !== qid) : [...prev, qid])
  }

  const randomSelect = async () => {
    try {
      const res = await api.post('/questions/random', { count: 5 })
      const ids = (res.data || []).map(q => q.question_id)
      setSelectedQids(ids)
      toast.success(`已随机选择 ${ids.length} 道题目`)
    } catch (e) {}
  }

  const submitForm = async (e) => {
    e.preventDefault()
    if (selectedQids.length === 0) { toast.error('请至少选择一道题目'); return }
    setSubmitting(true)
    try {
      const perScore = Math.floor(form.total_score / selectedQids.length)
      const question_scores = {}
      selectedQids.forEach((qid, i) => { question_scores[qid] = i === 0 ? perScore + (form.total_score - perScore * selectedQids.length) : perScore })
      const examSubject = form.subject === '__new__' ? (form.newSubject || '') : form.subject
      await api.post('/exams/', {
        title: form.title,
        subject: examSubject || null,
        description: form.description,
        duration: Number(form.duration),
        total_score: Number(form.total_score),
        question_ids: selectedQids,
        question_scores,
        start_time: form.start_time || null,
        end_time: form.end_time || null
      })
      toast.success('考试创建成功')
      setShowForm(false)
      load()
      loadSubjects()
    } catch (e) {} finally { setSubmitting(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">考试列表</h1>
        <div className="flex items-center gap-3">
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
          {isTeacher && (
            <button
              onClick={openCreate}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              <FiPlus className="w-4 h-4" /> 创建考试
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : exams.length === 0 ? (
        <EmptyState title="暂无考试" description="还没有发布的考试" />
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
                <div className="flex items-center gap-2 flex-1 pr-2">
                  <h3 className="text-lg font-semibold text-gray-900">{exam.title}</h3>
                  {exam.subject && (
                    <span className="px-2 py-0.5 text-xs bg-blue-100 text-blue-700 rounded">{exam.subject}</span>
                  )}
                </div>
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
              {exam.status === 'published' ? (
                <div className="flex gap-2">
                <Link
                  to={`/exams/${exam.exam_id}`}
                  className="flex-1 flex items-center justify-center gap-2 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                >
                  <FiPlayCircle className="w-4 h-4" /> 开始考试
                </Link>
                <Link
                  to={`/exams/${exam.exam_id}?mode=practice`}
                  className="flex items-center justify-center gap-2 py-2 px-3 border border-primary-300 text-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm"
                >
                  练习
                </Link>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 py-2 bg-gray-100 text-gray-400 rounded-lg cursor-not-allowed">
                  <FiPlayCircle className="w-4 h-4" />
                  {exam.status === 'draft' ? '未发布' : '已归档'}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <form onSubmit={submitForm} className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-gray-900">创建考试</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm text-gray-700 mb-1">考试标题 *</label>
                  <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">科目</label>
                  <select value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                    <option value="">选择科目</option>
                    {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                    <option value="__new__">+ 新建科目</option>
                  </select>
                </div>
                {form.subject === '__new__' && (
                  <div>
                    <label className="block text-sm text-gray-700 mb-1">新科目名称</label>
                    <input value={form.newSubject || ''} onChange={e => setForm({...form, newSubject: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg" placeholder="输入科目名称" />
                  </div>
                )}
                <div className="col-span-2">
                  <label className="block text-sm text-gray-700 mb-1">考试描述</label>
                  <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">考试时长（分钟）</label>
                  <input type="number" min="1" value={form.duration} onChange={e => setForm({...form, duration: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">总分</label>
                  <input type="number" min="1" value={form.total_score} onChange={e => setForm({...form, total_score: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">开始时间</label>
                  <input type="datetime-local" value={form.start_time} onChange={e => setForm({...form, start_time: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">结束时间</label>
                  <input type="datetime-local" value={form.end_time} onChange={e => setForm({...form, end_time: e.target.value})} className="w-full px-3 py-2 border border-gray-300 rounded-lg" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-gray-700">选择题目 * (已选 {selectedQids.length} 题)</label>
                  <button type="button" onClick={randomSelect} className="text-sm text-primary-600 hover:text-primary-700">随机抽题</button>
                </div>
                {allQuestions.length === 0 ? (
                  <p className="text-sm text-gray-400">暂无可用题目，请先在题库中添加</p>
                ) : (
                  <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg divide-y">
                    {allQuestions.map(q => (
                      <label key={q.question_id} className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 cursor-pointer">
                        <input type="checkbox" checked={selectedQids.includes(q.question_id)} onChange={() => toggleQuestion(q.question_id)} />
                        <span className="flex-1 text-sm text-gray-800 truncate">{q.content}</span>
                        <span className="text-xs text-gray-500 shrink-0">{q.type === 'single_choice' ? '单选' : q.type === 'multiple_choice' ? '多选' : q.type === 'text' ? '主观' : '编程'}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">取消</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50">
                  {submitting ? '创建中...' : '创建考试'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
