import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiXCircle, FiRefreshCw, FiCheck, FiAlertTriangle } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'

const difficultyMap = {
  easy: { label: '简单', color: 'bg-green-100 text-green-700' },
  medium: { label: '中等', color: 'bg-yellow-100 text-yellow-700' },
  hard: { label: '困难', color: 'bg-red-100 text-red-700' },
}

export default function WrongQuestions() {
  const [wrongQuestions, setWrongQuestions] = useState([])
  const [questions, setQuestions] = useState({})
  const [selectedTag, setSelectedTag] = useState('')
  const [showRetry, setShowRetry] = useState(false)
  const [retryQuestions, setRetryQuestions] = useState([])
  const [retryIndex, setRetryIndex] = useState(0)
  const [retryAnswer, setRetryAnswer] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchWrongQuestions()
  }, [])

  const fetchWrongQuestions = async () => {
    try {
      setError(null)
      const res = await api.get('/wrong-questions', { params: { limit: 100 } })
      const wqs = Array.isArray(res.data) ? res.data : (res.data?.wrong_questions || [])
      setWrongQuestions(wqs)

      const questionIds = [...new Set(wqs.map(w => w.question_id).filter(Boolean))]
      if (questionIds.length > 0) {
        try {
          const qRes = await api.get('/questions', { params: { limit: 100 } })
          const qArr = Array.isArray(qRes.data) ? qRes.data : (qRes.data?.questions || [])
          const qMap = {}
          qArr.forEach(q => { if (q?.question_id) qMap[q.question_id] = q })
          setQuestions(qMap)
        } catch (e) {
          console.error('Failed to fetch question details:', e)
        }
      }
    } catch (err) {
      console.error('Failed to fetch wrong questions:', err)
      setError(err.response?.data?.detail || '加载错题失败')
    } finally {
      setLoading(false)
    }
  }

  const allTags = [...new Set(
    wrongQuestions
      .filter(w => w?.question_id && questions[w.question_id])
      .flatMap(w => questions[w.question_id]?.tags || [])
  )]

  const filteredQuestions = selectedTag
    ? wrongQuestions.filter(w => {
        const q = questions[w.question_id]
        return q && (q.tags || []).includes(selectedTag)
      })
    : wrongQuestions

  const startRetry = () => {
    const qs = [...filteredQuestions]
      .filter(w => w?.question_id && questions[w.question_id])
      .sort(() => Math.random() - 0.5)
      .slice(0, 5)
    if (qs.length === 0) {
      toast.error('没有可重练的错题')
      return
    }
    setRetryQuestions(qs)
    setRetryIndex(0)
    setRetryAnswer('')
    setShowRetry(true)
  }

  const handleRetryAnswer = () => {
    const current = retryQuestions[retryIndex]
    if (!current?.question_id) return
    const q = questions[current.question_id]
    if (!q) return

    const isCorrect = q.type === 'single_choice'
      ? retryAnswer === q.answer
      : retryAnswer.trim().toLowerCase().includes((q.answer || '').toLowerCase())

    if (isCorrect) {
      toast.success('回答正确！')
    } else {
      toast.error(`回答错误，正确答案是：${q.answer}`)
    }

    if (retryIndex < retryQuestions.length - 1) {
      setRetryIndex(prev => prev + 1)
      setRetryAnswer('')
    } else {
      toast.success('重练完成！')
      setShowRetry(false)
    }
  }

  const addNote = async (wrongQuestionId, note) => {
    if (!wrongQuestionId) return
    try {
      await api.put(`/wrong-questions/${wrongQuestionId}/notes?notes=${encodeURIComponent(note)}`)
      setWrongQuestions(prev => prev.map(w => w.wrong_question_id === wrongQuestionId ? { ...w, notes: note } : w))
      toast.success('笔记已保存')
    } catch (err) {
      toast.error('保存失败')
    }
  }

  if (showRetry && retryQuestions.length > 0) {
    const current = retryQuestions[retryIndex]
    if (!current?.question_id) {
      return (
        <div className="flex flex-col items-center justify-center py-12">
          <FiAlertTriangle className="w-12 h-12 text-yellow-500 mb-4" />
          <p className="text-gray-500">重练数据异常</p>
          <button onClick={() => setShowRetry(false)} className="mt-4 px-4 py-2 bg-rose-500 text-white rounded-lg">
            返回错题本
          </button>
        </div>
      )
    }
    const q = questions[current.question_id]
    if (!q) {
      return (
        <div className="flex flex-col items-center justify-center py-12">
          <FiAlertTriangle className="w-12 h-12 text-yellow-500 mb-4" />
          <p className="text-gray-500">题目数据加载失败</p>
          <button onClick={() => setShowRetry(false)} className="mt-4 px-4 py-2 bg-rose-500 text-white rounded-lg">
            返回错题本
          </button>
        </div>
      )
    }

    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">错题重练</h2>
            <span className="text-sm text-gray-500">{retryIndex + 1} / {retryQuestions.length}</span>
          </div>
          <div className="mb-4">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyMap[q.difficulty]?.color || 'bg-gray-100 text-gray-600'}`}>
              {difficultyMap[q.difficulty]?.label || q.difficulty}
            </span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">{q.content}</h3>
          {(q.type === 'single_choice' || q.type === 'multiple_choice') && (
            <div className="space-y-3 mb-6">
              {(q.options || []).map((option, index) => (
                <label
                  key={index}
                  className={`flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                    retryAnswer === String.fromCharCode(65 + index)
                      ? 'border-rose-400 bg-rose-50'
                      : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="retry-answer"
                    checked={retryAnswer === String.fromCharCode(65 + index)}
                    onChange={() => setRetryAnswer(String.fromCharCode(65 + index))}
                    className="w-4 h-4 text-rose-500"
                  />
                  <span className="font-medium text-gray-700">{String.fromCharCode(65 + index)}.</span>
                  <span className="text-gray-600">{option}</span>
                </label>
              ))}
            </div>
          )}
          {q.type === 'text' && (
            <textarea
              value={retryAnswer}
              onChange={(e) => setRetryAnswer(e.target.value)}
              placeholder="请输入您的答案..."
              rows={4}
              className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none resize-none mb-6"
            />
          )}
          <div className="flex gap-3">
            <button
              onClick={() => setShowRetry(false)}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors text-sm"
            >
              退出重练
            </button>
            <button
              onClick={handleRetryAnswer}
              disabled={!retryAnswer}
              className="flex-1 py-2.5 bg-rose-500 text-white rounded-xl hover:bg-rose-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {retryIndex < retryQuestions.length - 1 ? '下一题' : '完成'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <FiAlertTriangle className="w-12 h-12 text-yellow-500 mb-4" />
        <p className="text-gray-500 mb-4">{error}</p>
        <button onClick={fetchWrongQuestions} className="px-4 py-2 bg-rose-500 text-white rounded-xl text-sm">
          重新加载
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">错题本</h1>
          <p className="text-sm text-gray-500 mt-1">记录和重练你的错题</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-500">共 {wrongQuestions.length} 题</span>
          <button
            onClick={startRetry}
            className="flex items-center gap-2 px-5 py-2.5 bg-rose-500 text-white rounded-xl hover:bg-rose-600 transition-colors text-sm font-medium"
          >
            <FiRefreshCw className="w-4 h-4" />
            错题重练
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedTag('')}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
            !selectedTag ? 'bg-rose-500 text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
          }`}
        >
          全部
        </button>
        {allTags.map((tag) => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              selectedTag === tag ? 'bg-rose-500 text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : wrongQuestions.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FiXCircle className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500 text-lg mb-1">暂无错题</p>
          <p className="text-gray-400 text-sm">继续做题，错题会自动收集到这里</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((item, index) => {
            if (!item?.question_id) return null
            const q = questions[item.question_id]
            if (!q) return (
              <div key={item.wrong_question_id || index} className="bg-white rounded-2xl p-6 border border-gray-100">
                <div className="flex items-center gap-3 text-gray-400">
                  <FiAlertTriangle className="w-5 h-5" />
                  <span className="text-sm">题目数据不可用</span>
                </div>
              </div>
            )
            return (
              <motion.div
                key={item.wrong_question_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${difficultyMap[q.difficulty]?.color || 'bg-gray-100 text-gray-600'}`}>
                        {difficultyMap[q.difficulty]?.label || q.difficulty}
                      </span>
                      <span className="text-xs text-gray-400">重试 {item.retry_count || 0} 次</span>
                    </div>
                    <h3 className="text-base font-medium text-gray-900 mb-2">{q.content}</h3>
                  </div>
                </div>

                {q.options && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {(q.options || []).map((option, i) => {
                      const letter = String.fromCharCode(65 + i)
                      const isCorrect = letter === q.answer
                      const isWrong = letter === item.user_answer
                      return (
                        <div
                          key={i}
                          className={`p-3 rounded-xl text-sm ${
                            isCorrect ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            isWrong ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            'bg-gray-50 text-gray-500'
                          }`}
                        >
                          <span className="font-medium">{letter}.</span> {option}
                          {isCorrect && <FiCheck className="inline ml-2 w-4 h-4" />}
                          {isWrong && <FiXCircle className="inline ml-2 w-4 h-4" />}
                        </div>
                      )
                    })}
                  </div>
                )}

                <div className="flex items-center gap-2 mb-4">
                  {(q.tags || []).map((tag) => (
                    <span key={tag} className="px-2.5 py-0.5 bg-gray-100 text-gray-500 rounded-full text-xs">
                      {tag}
                    </span>
                  ))}
                </div>

                <div>
                  <input
                    type="text"
                    placeholder="添加笔记..."
                    defaultValue={item.notes || ''}
                    onBlur={(e) => addNote(item.wrong_question_id, e.target.value)}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none text-sm text-gray-700 placeholder-gray-400"
                  />
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
