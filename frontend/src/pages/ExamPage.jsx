import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiClock, FiCheckCircle, FiXCircle, FiAward, FiArrowLeft } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'

const typeLabel = {
  single_choice: '单选题',
  multiple_choice: '多选题',
  fill_blank: '填空题',
  text: '主观题',
  code: '编程题'
}

export default function ExamPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [remaining, setRemaining] = useState(0)
  const [tabSwitchCount, setTabSwitchCount] = useState(0)

  const timerRef = useRef(null)
  const startTimeRef = useRef(null)
  const submittedRef = useRef(false)
  const answersRef = useRef({})

  useEffect(() => {
    load()
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // 切屏检测
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && !submittedRef.current && !result) {
        setTabSwitchCount(prev => {
          const next = prev + 1
          if (next >= 3) {
            toast.error('检测到多次切屏，将自动交卷')
            handleSubmit(true)
          } else {
            toast(`检测到切屏 (${next}/3)，超过3次将自动交卷`, { icon: '⚠️' })
          }
          return next
        })
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [result])

  const load = async () => {
    submittedRef.current = false
    setLoading(true)
    try {
      const [examRes, qRes] = await Promise.all([
        api.get(`/exams/${id}`),
        api.get(`/exams/${id}/questions`, { params: { shuffle: true } })
      ])
      setExam(examRes.data)
      setQuestions(Array.isArray(qRes.data) ? qRes.data : [])
      const durationSec = (examRes.data?.duration || 0) * 60
      setRemaining(durationSec)
      startTimeRef.current = Date.now()

      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => {
        setRemaining(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current)
            if (!submittedRef.current) {
              handleSubmit(true)
            }
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (e) {} finally {
      setLoading(false)
    }
  }

  const setSingle = (qid, val) => {
    setAnswers(prev => {
      const next = { ...prev, [qid]: val }
      answersRef.current = next
      return next
    })
  }

  const toggleMulti = (qid, val) => {
    setAnswers(prev => {
      const cur = prev[qid] ? prev[qid].split(',').filter(Boolean) : []
      const idx = cur.indexOf(val)
      if (idx >= 0) cur.splice(idx, 1)
      else cur.push(val)
      cur.sort()
      const next = { ...prev, [qid]: cur.join(',') }
      answersRef.current = next
      return next
    })
  }

  const setText = (qid, val) => {
    setAnswers(prev => {
      const next = { ...prev, [qid]: val }
      answersRef.current = next
      return next
    })
  }

  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const ss = s % 60
    return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
  }

  const handleSubmit = async (auto = false) => {
    if (submittedRef.current) return
    if (!auto && !window.confirm('确定要交卷吗？')) return
    submittedRef.current = true
    setSubmitting(true)
    const currentAnswers = answersRef.current
    const duration = Math.max(0, Math.floor((Date.now() - (startTimeRef.current || Date.now())) / 1000))
    try {
      const res = await api.post(`/exams/${id}/submit`, {
        answers: currentAnswers,
        duration
      })
      setResult(res.data)
      if (timerRef.current) clearInterval(timerRef.current)
      if (auto) toast('时间到，已自动交卷', { icon: '⏰' })
      else toast.success('交卷成功')
    } catch (e) {
      submittedRef.current = false
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="text-gray-500">加载中...</div>
  }

  if (!exam) {
    return <div className="text-gray-400">考试不存在</div>
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="sticky top-16 z-20 bg-white rounded-lg shadow p-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{exam.title}</h1>
          <p className="text-sm text-gray-500">
            共 {questions.length} 题 · 总分 {exam.total_score}
          </p>
        </div>
        <div className="flex items-center gap-2 text-lg font-mono">
          <FiClock className={`w-5 h-5 ${remaining < 60 ? 'text-red-500' : 'text-primary-600'}`} />
          <span className={remaining < 60 ? 'text-red-500' : 'text-gray-900'}>
            {formatTime(remaining)}
          </span>
          {tabSwitchCount > 0 && (
            <span className="text-sm text-red-500 ml-4">切屏 {tabSwitchCount}/3</span>
          )}
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-10 text-center text-gray-400">
          暂无题目
        </div>
      ) : (
        questions.map((q, idx) => (
          <motion.div
            key={q.question_id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="bg-white rounded-lg shadow p-5"
          >
            <div className="flex items-start gap-2 mb-3">
              <span className="text-primary-600 font-bold">{idx + 1}.</span>
              <span className="px-2 py-0.5 text-xs bg-primary-50 text-primary-700 rounded">
                {typeLabel[q.type] || q.type}
              </span>
              <p className="flex-1 text-gray-900 whitespace-pre-wrap">{q.content}</p>
            </div>

            {q.type === 'single_choice' && (
              <div className="space-y-2 ml-6">
                {(q.options || []).map((opt, i) => {
                  const letter = String.fromCharCode(65 + i)
                  const selected = answers[q.question_id] === letter
                  return (
                    <label
                      key={i}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                        selected ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.question_id}
                        checked={selected}
                        onChange={() => setSingle(q.question_id, letter)}
                        className="hidden"
                      />
                      <span className="font-medium">{letter}.</span>
                      <span>{opt}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {q.type === 'multiple_choice' && (
              <div className="space-y-2 ml-6">
                {(q.options || []).map((opt, i) => {
                  const letter = String.fromCharCode(65 + i)
                  const cur = answers[q.question_id] ? answers[q.question_id].split(',') : []
                  const selected = cur.includes(letter)
                  return (
                    <label
                      key={i}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                        selected ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() => toggleMulti(q.question_id, letter)}
                        className="hidden"
                      />
                      <span className="font-medium">{letter}.</span>
                      <span>{opt}</span>
                    </label>
                  )
                })}
              </div>
            )}

            {q.type === 'code' && (
              <div className="ml-6">
                <textarea
                  value={answers[q.question_id] || ''}
                  onChange={(e) => setText(q.question_id, e.target.value)}
                  rows={6}
                  placeholder="请输入代码..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none font-mono text-sm"
                />
              </div>
            )}

            {q.type === 'fill_blank' && (
              <div className="ml-6">
                <input
                  type="text"
                  value={answers[q.question_id] || ''}
                  onChange={(e) => setText(q.question_id, e.target.value)}
                  placeholder="请输入答案...（多个空用 | 分隔）"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                />
                <p className="text-xs text-gray-400 mt-1">多个答案用竖线 | 分隔</p>
              </div>
            )}

            {q.type === 'text' && (
              <div className="ml-6">
                <textarea
                  value={answers[q.question_id] || ''}
                  onChange={(e) => setText(q.question_id, e.target.value)}
                  rows={4}
                  placeholder="请输入答案..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                />
              </div>
            )}
          </motion.div>
        ))
      )}

      <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-white border-t border-gray-200 p-4 flex items-center justify-between">
        <span className="text-sm text-gray-500">
          已答 {Object.values(answers).filter(v => v && String(v).length > 0).length} / {questions.length}
        </span>
        <button
          onClick={() => handleSubmit(false)}
          disabled={submitting}
          className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
        >
          {submitting ? '提交中...' : '交卷'}
        </button>
      </div>

      {result && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md text-center"
          >
            <FiAward className="w-16 h-16 mx-auto text-yellow-500 mb-3" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">考试完成</h2>
            <div className="text-5xl font-bold text-primary-600 my-4">
              {result.score} <span className="text-lg text-gray-500">/ {result.total_score}</span>
            </div>
            <div className="flex justify-around text-sm text-gray-600 mt-4 mb-6">
              <div className="flex items-center gap-1">
                <FiCheckCircle className="w-4 h-4 text-green-500" />
                正确 {result.correct_count}
              </div>
              <div className="flex items-center gap-1">
                <FiXCircle className="w-4 h-4 text-red-500" />
                错误 {result.wrong_count}
              </div>
            </div>
            <button
              onClick={() => navigate('/exams')}
              className="w-full py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center justify-center gap-2"
            >
              <FiArrowLeft className="w-4 h-4" /> 返回列表
            </button>
            <button
              onClick={() => window.print()}
              className="w-full py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 flex items-center justify-center gap-2 mt-2"
            >
              打印试卷
            </button>
          </motion.div>
        </div>
      )}
    </div>
  )
}
