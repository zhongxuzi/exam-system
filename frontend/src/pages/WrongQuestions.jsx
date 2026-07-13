import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { FiEdit3, FiRefreshCw, FiTrash2, FiSave } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { ws } from '../services/websocket'

const typeLabel = {
  single_choice: '单选题',
  multiple_choice: '多选题',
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

export default function WrongQuestions() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [notesDraft, setNotesDraft] = useState({})
  const [editing, setEditing] = useState(null)
  const [filterType, setFilterType] = useState('')
  const [filterDifficulty, setFilterDifficulty] = useState('')
  const [retryMode, setRetryMode] = useState(false)
  const [retryQuestions, setRetryQuestions] = useState([])
  const [retryAnswers, setRetryAnswers] = useState({})
  const [retryLoading, setRetryLoading] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [showAnalysis, setShowAnalysis] = useState(false)

  useEffect(() => {
    load()
  }, [])

  // WebSocket 实时监听错题变更
  useEffect(() => {
    const unsub = ws.on('wrong_questions_updated', (msg) => {
      toast.success(`检测到错题更新（新增 ${msg.data?.count || 0} 道），正在刷新...`)
      load()
    })
    return () => unsub()
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/wrong-questions/')
      const list = Array.isArray(res.data) ? res.data : []
      setItems(list)
      const drafts = {}
      list.forEach(it => { drafts[it.wrong_question_id] = it.notes || '' })
      setNotesDraft(drafts)
    } catch (e) {} finally {
      setLoading(false)
    }
  }

  const filtered = useMemo(() => {
    return items.filter(it => {
      const q = it.question || {}
      if (filterType && q.type !== filterType) return false
      if (filterDifficulty && q.difficulty !== filterDifficulty) return false
      return true
    })
  }, [items, filterType, filterDifficulty])

  const saveNotes = async (it) => {
    try {
      await api.put(`/wrong-questions/${it.wrong_question_id}/notes`, {
        notes: notesDraft[it.wrong_question_id] || ''
      })
      toast.success('笔记已保存')
      setEditing(null)
      setItems(prev => prev.map(x => x.wrong_question_id === it.wrong_question_id
        ? { ...x, notes: notesDraft[it.wrong_question_id] || '' }
        : x))
    } catch (e) {}
  }

  const retry = async (it) => {
    try {
      await api.post(`/wrong-questions/${it.wrong_question_id}/retry`)
      toast.success('已标记重练')
      load()
    } catch (e) {}
  }

  const remove = async (it) => {
    if (!window.confirm('确定要从错题本中移除吗？')) return
    try {
      await api.delete(`/wrong-questions/${it.wrong_question_id}`)
      setItems(prev => prev.filter(x => x.wrong_question_id !== it.wrong_question_id))
      toast.success('已移除')
    } catch (e) {}
  }

  const startRetry = async () => {
    setRetryLoading(true)
    try {
      const res = await api.post('/wrong-questions/retry', { count: 5 })
      setRetryQuestions(res.data?.questions || [])
      setRetryAnswers({})
      setRetryMode(true)
    } catch (e) {} finally { setRetryLoading(false) }
  }

  const loadAnalysis = async () => {
    try {
      const res = await api.get('/wrong-questions/analysis')
      setAnalysis(res.data)
      setShowAnalysis(true)
    } catch (e) {}
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">错题本</h1>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
        >
          打印错题
        </button>
        <button
          onClick={startRetry}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
        >
          错题重练
        </button>
        <button
          onClick={loadAnalysis}
          className="flex items-center gap-2 px-4 py-2 border border-primary-300 text-primary-600 rounded-lg hover:bg-primary-50 text-sm"
        >
          错题分析
        </button>
      </div>

      <div className="bg-white rounded-lg shadow p-4 flex flex-wrap gap-3">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="">全部题型</option>
          <option value="single_choice">单选题</option>
          <option value="multiple_choice">多选题</option>
          <option value="text">主观题</option>
          <option value="code">编程题</option>
        </select>
        <select
          value={filterDifficulty}
          onChange={(e) => setFilterDifficulty(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="">全部难度</option>
          <option value="easy">简单</option>
          <option value="medium">中等</option>
          <option value="hard">困难</option>
        </select>
      </div>

      {loading ? (
        <div className="text-gray-500">加载中...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-10 text-center text-gray-400">
          暂无错题
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((it, idx) => {
            const q = it.question || {}
            return (
              <motion.div
                key={it.wrong_question_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.03 }}
                className="bg-white rounded-lg shadow p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 text-xs bg-primary-50 text-primary-700 rounded">
                    {typeLabel[q.type] || q.type}
                  </span>
                  <span className={`px-2 py-0.5 text-xs rounded ${difficultyColor[q.difficulty] || 'bg-gray-100 text-gray-700'}`}>
                    {difficultyLabel[q.difficulty] || q.difficulty}
                  </span>
                  <span className="px-2 py-0.5 text-xs bg-red-50 text-red-600 rounded">
                    错误 {it.retry_count || 0} 次
                  </span>
                </div>

                <p className="text-gray-900 whitespace-pre-wrap">{q.content}</p>

                {q.options && q.options.length > 0 && (
                  <div className="space-y-1 text-sm text-gray-600">
                    {q.options.map((opt, i) => (
                      <div key={i}>{String.fromCharCode(65 + i)}. {opt}</div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div className="p-3 bg-red-50 rounded-lg">
                    <div className="text-red-600 font-medium mb-1">我的答案</div>
                    <div className="text-gray-800">{it.user_answer || '（未作答）'}</div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="text-green-600 font-medium mb-1">正确答案</div>
                    <div className="text-gray-800">{it.correct_answer || q.answer || '-'}</div>
                  </div>
                </div>

                <div>
                  <div className="text-sm text-gray-600 font-medium mb-1 flex items-center gap-1">
                    <FiEdit3 className="w-4 h-4" /> 笔记
                  </div>
                  {editing === it.wrong_question_id ? (
                    <div className="space-y-2">
                      <textarea
                        value={notesDraft[it.wrong_question_id] || ''}
                        onChange={(e) => setNotesDraft(prev => ({ ...prev, [it.wrong_question_id]: e.target.value }))}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                        placeholder="写下你的思考..."
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => saveNotes(it)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
                        >
                          <FiSave className="w-4 h-4" /> 保存
                        </button>
                        <button
                          onClick={() => {
                            setEditing(null)
                            setNotesDraft(prev => ({ ...prev, [it.wrong_question_id]: it.notes || '' }))
                          }}
                          className="px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => setEditing(it.wrong_question_id)}
                      className="p-3 bg-gray-50 rounded-lg text-gray-700 min-h-[40px] cursor-pointer hover:bg-gray-100"
                    >
                      {it.notes || <span className="text-gray-400">点击添加笔记...</span>}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => retry(it)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 text-sm"
                  >
                    <FiRefreshCw className="w-4 h-4" /> 标记重练
                  </button>
                  <button
                    onClick={() => remove(it)}
                    className="flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 text-sm"
                  >
                    <FiTrash2 className="w-4 h-4" /> 移除
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {showAnalysis && analysis && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-40 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">错题分析</h2>
              <button onClick={() => setShowAnalysis(false)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-700 mb-2">重练进度</h3>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-gray-200 rounded-full h-3">
                    <div className="bg-primary-600 h-3 rounded-full" style={{width: `${analysis.retry_progress?.rate || 0}%`}} />
                  </div>
                  <span className="text-sm text-gray-600">{analysis.retry_progress?.rate || 0}%</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">已重练 {analysis.retry_progress?.retried || 0}/{analysis.retry_progress?.total || 0} 题</p>
              </div>
              {Object.keys(analysis.by_type || {}).length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">按题型分布</h3>
                  <div className="space-y-2">
                    {Object.entries(analysis.by_type).map(([type, count]) => (
                      <div key={type} className="flex items-center gap-2">
                        <span className="text-sm text-gray-600 w-16">{type === 'single_choice' ? '单选' : type === 'multiple_choice' ? '多选' : type === 'text' ? '主观' : '编程'}</span>
                        <div className="flex-1 bg-gray-100 rounded-full h-2">
                          <div className="bg-blue-500 h-2 rounded-full" style={{width: `${count / analysis.total * 100}%`}} />
                        </div>
                        <span className="text-sm text-gray-500 w-8 text-right">{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {Object.keys(analysis.by_knowledge || {}).length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-700 mb-2">薄弱知识点 TOP</h3>
                  <div className="space-y-2">
                    {Object.entries(analysis.by_knowledge).slice(0, 5).map(([kp, count]) => (
                      <div key={kp} className="flex items-center gap-2">
                        <span className="text-sm text-gray-600 flex-1 truncate">{kp}</span>
                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded">{count} 题错误</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
