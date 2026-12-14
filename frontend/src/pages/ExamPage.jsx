import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
  const [searchParams] = useSearchParams()
  const isPractice = searchParams.get('mode') === 'practice'

  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState(null)
  const [remaining, setRemaining] = useState(0)
  const [tabSwitchCount, setTabSwitchCount] = useState(0)
  const [questionResults, setQuestionResults] = useState([])
  const [practiceAnswers, setPracticeAnswers] = useState({})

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

  // 切屏检测（练习模式下不检测）
  useEffect(() => {
    if (isPractice) return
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
  }, [result, isPractice])

  const load = async () => {
    submittedRef.current = false
    setLoading(true)
    try {
      if (isPractice) {
        // 练习模式：不限时，直接返回答案和解析
        const res = await api.post(`/exams/${id}/practice`, {})
        setExam({ exam_id: id, title: res.data?.title || '练习模式', duration: 0, total_score: 0 })
        const qs = res.data?.questions || []
        setQuestions(qs)
        // 保存正确答案用于提交后对照
        const ansMap = {}
        qs.forEach(q => { ansMap[q.question_id] = q.answer })
        setPracticeAnswers(ansMap)
      } else {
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
      }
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
    if (!auto && !window.confirm(isPractice ? '确定要查看成绩吗？' : '确定要交卷吗？')) return
    submittedRef.current = true
    setSubmitting(true)
    const currentAnswers = answersRef.current

    if (isPractice) {
      // 练习模式：本地判分，不提交到服务器
      let correct = 0
      const results = questions.map(q => {
        const userAns = currentAnswers[q.question_id] || ''
        const correctAns = practiceAnswers[q.question_id] || q.answer || ''
        const isCorrect = userAns.toString().trim().toLowerCase() === correctAns.toString().trim().toLowerCase()
        if (isCorrect) correct++
        return {
          question_id: q.question_id,
          content: q.content,
          type: q.type,
          difficulty: q.difficulty,
          options: q.options || [],
          user_answer: userAns,
          correct_answer: correctAns,
          is_correct: isCorrect,
          score: 0,
          analysis: q.analysis || '',
          knowledge_points: q.knowledge_points || [],
        }
      })
      setResult({
        score: correct,
        total_score: questions.length,
        correct_count: correct,
        wrong_count: questions.length - correct,
        message: '练习完成',
      })
      setQuestionResults(results)
      setSubmitting(false)
      return
    }

    const duration = Math.max(0, Math.floor((Date.now() - (startTimeRef.current || Date.now())) / 1000))
    try {
      const res = await api.post(`/exams/${id}/submit`, {
        answers: currentAnswers,
        duration
      })
      setResult(res.data)
      setQuestionResults(res.data.question_results || [])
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
          <h1 className="text-xl font-bold text-gray-900">
            {exam.title}
            {isPractice && <span className="ml-2 text-sm px-2 py-0.5 bg-green-100 text-green-700 rounded-full">练习模式</span>}
          </h1>
          <p className="text-sm text-gray-500">
            共 {questions.length} 题{!isPractice && ` · 总分 ${exam.total_score}`}
          </p>
        </div>
        {!isPractice && (
          <div className="flex items-center gap-2 text-lg font-mono">
            <FiClock className={`w-5 h-5 ${remaining < 60 ? 'text-red-500' : 'text-primary-600'}`} />
            <span className={remaining < 60 ? 'text-red-500' : 'text-gray-900'}>
              {formatTime(remaining)}
            </span>
            {tabSwitchCount > 0 && (
              <span className="text-sm text-red-500 ml-4">切屏 {tabSwitchCount}/3</span>
            )}
          </div>
        )}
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
          {submitting ? '提交中...' : isPractice ? '查看成绩' : '交卷'}
        </button>
      </div>

      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-sm overflow-y-auto py-8"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl mx-4 overflow-hidden"
          >
            {/* 结果头部 */}
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 text-white text-center">
              <div className="text-5xl font-bold mb-2">{result.score}</div>
              <div className="text-lg opacity-90">总分 {result.total_score}</div>
              <div className="flex justify-center gap-6 mt-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{result.correct_count}</div>
                  <div className="text-sm opacity-80">正确</div>
                </div>
                <div className="w-px bg-white/30" />
                <div className="text-center">
                  <div className="text-2xl font-bold">{result.wrong_count}</div>
                  <div className="text-sm opacity-80">错误</div>
                </div>
                <div className="w-px bg-white/30" />
                <div className="text-center">
                  <div className="text-2xl font-bold">{result.total_score > 0 ? Math.round(result.score / result.total_score * 100) : 0}%</div>
                  <div className="text-sm opacity-80">正确率</div>
                </div>
              </div>
            </div>

            {/* 逐题结果 */}
            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <svg className="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                逐题详情
              </h3>
              {questionResults.map((q, index) => (
                <div
                  key={q.question_id}
                  className={`p-4 rounded-xl border-2 transition-all ${
                    q.is_correct
                      ? 'border-green-200 bg-green-50'
                      : 'border-red-200 bg-red-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                      q.is_correct ? 'bg-green-500' : 'bg-red-500'
                    }`}>
                      {q.is_correct ? '✓' : '✗'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-gray-500">第 {index + 1} 题</span>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                          {q.type === 'single_choice' ? '单选' : q.type === 'multiple_choice' ? '多选' : q.type === 'fill_blank' ? '填空' : q.type === 'text' ? '问答' : '编程'}
                        </span>
                        <span className={`text-xs px-1.5 py-0.5 rounded ${
                          q.difficulty === 'easy' ? 'bg-green-100 text-green-600' :
                          q.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                          'bg-red-100 text-red-600'
                        }`}>
                          {q.difficulty === 'easy' ? '简单' : q.difficulty === 'medium' ? '中等' : '困难'}
                        </span>
                        <span className="text-xs text-gray-400 ml-auto">{q.score}分</span>
                      </div>
                      <p className="text-sm text-gray-800 mb-2 whitespace-pre-wrap">{q.content}</p>

                      {/* 用户答案 vs 正确答案 */}
                      <div className="grid grid-cols-2 gap-3 mt-2">
                        <div className={`p-2 rounded-lg text-sm ${q.is_correct ? 'bg-green-100' : 'bg-red-100'}`}>
                          <span className="text-xs font-medium text-gray-500 block mb-1">你的答案</span>
                          <span className={q.is_correct ? 'text-green-700' : 'text-red-700'}>
                            {q.user_answer || '(未作答)'}
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-green-100 text-sm">
                          <span className="text-xs font-medium text-gray-500 block mb-1">正确答案</span>
                          <span className="text-green-700">{q.correct_answer}</span>
                        </div>
                      </div>

                      {/* 解析 */}
                      {q.analysis && (
                        <div className="mt-2 p-3 bg-indigo-50 rounded-lg border border-indigo-100">
                          <div className="text-xs font-medium text-indigo-500 mb-1">📖 解析</div>
                          <p className="text-sm text-gray-600 whitespace-pre-wrap">{q.analysis}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 底部按钮 */}
            <div className="p-4 border-t border-gray-100 flex justify-end gap-3">
              <button
                onClick={() => navigate('/exams')}
                className="px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:from-indigo-600 hover:to-purple-700 transition-all font-medium"
              >
                返回考试列表
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
