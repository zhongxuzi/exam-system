import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiClock, FiChevronLeft, FiChevronRight, FiFlag, FiCheck } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function ExamPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState(new Set())
  const [timeLeft, setTimeLeft] = useState(0)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submittedScore, setSubmittedScore] = useState(0)

  useEffect(() => {
    const fetchExam = async () => {
      try {
        const [examRes, questionsRes] = await Promise.all([
          api.get(`/exams/${id}`),
          api.get(`/exams/${id}/questions`),
        ])
        setExam(examRes.data)
        setQuestions(questionsRes.data)
        setTimeLeft(examRes.data.duration * 60)
      } catch (err) {
        toast.error('加载考试失败')
        navigate('/exams')
      } finally {
        setLoading(false)
      }
    }
    fetchExam()
  }, [id, navigate])

  const currentQuestion = questions[currentIndex]

  useEffect(() => {
    if (!exam || timeLeft <= 0) return
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [exam])

  useEffect(() => {
    if (!exam || timeLeft > 0) return
    if (timeLeft === 0 && !isSubmitted) {
      handleSubmit()
    }
  }, [timeLeft])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const handleAnswer = (questionId, answer) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }))
  }

  const handleMultipleChoice = (questionId, option) => {
    setAnswers(prev => {
      const current = prev[questionId] ? prev[questionId].split(',') : []
      const newAnswers = current.includes(option)
        ? current.filter(a => a !== option)
        : [...current, option]
      return { ...prev, [questionId]: newAnswers.sort().join(',') }
    })
  }

  const toggleFlag = (questionId) => {
    setFlagged(prev => {
      const newFlagged = new Set(prev)
      newFlagged.has(questionId) ? newFlagged.delete(questionId) : newFlagged.add(questionId)
      return newFlagged
    })
  }

  const handleSubmit = useCallback(async () => {
    setIsSubmitted(true)
    setShowConfirm(false)

    try {
      const res = await api.post(`/exams/${id}/submit`, { answers })
      setSubmittedScore(res.data.score)
      toast.success(`考试完成！得分：${res.data.score}分`)
    } catch (err) {
      toast.error(err.response?.data?.detail || '提交失败')
    }
  }, [id, answers])

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-400">
        <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
          <FiClock className="w-6 h-6" />
        </div>
        加载中...
      </div>
    )
  }

  if (isSubmitted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 bg-rose-50 border border-rose-100 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <FiCheck className="w-12 h-12 text-rose-500" />
        </motion.div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">考试已提交</h1>
        <p className="text-gray-400 mb-2">您的答案已成功提交。</p>
        <p className="text-2xl font-bold text-rose-500 mb-8">{submittedScore} 分</p>
        <button
          onClick={() => navigate('/exams')}
          className="px-6 py-3 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors font-medium"
        >
          返回考试列表
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl p-4 mb-4 border border-gray-100 shadow-sm flex items-center justify-between sticky top-20 z-10">
        <h1 className="text-lg font-semibold text-gray-900">{exam?.title}</h1>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-2xl ${
            timeLeft < 300 ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-500'
          }`}>
            <FiClock className="w-4 h-4" />
            <span className="font-mono">{formatTime(timeLeft)}</span>
          </div>
          <button
            onClick={() => setShowConfirm(true)}
            className="px-4 py-2 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors font-medium"
          >
            交卷
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-400">
                  第 {currentIndex + 1} 题 / 共 {questions.length} 题
                </span>
              </div>

              <h2 className="text-lg font-medium text-gray-900 mb-6">
                {currentQuestion?.content}
              </h2>

              {currentQuestion?.type === 'single_choice' && (
                <div className="space-y-3">
                  {(currentQuestion.options || []).map((option, index) => (
                    <label
                      key={index}
                      className={`flex items-center gap-3 p-4 border-2 rounded-2xl cursor-pointer transition-all ${
                        answers[currentQuestion.question_id] === String.fromCharCode(65 + index)
                          ? 'border-rose-400 bg-rose-50'
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.question_id}`}
                        checked={answers[currentQuestion.question_id] === String.fromCharCode(65 + index)}
                        onChange={() => handleAnswer(currentQuestion.question_id, String.fromCharCode(65 + index))}
                        className="w-4 h-4 text-rose-500"
                      />
                      <span className="font-medium text-gray-500">{String.fromCharCode(65 + index)}.</span>
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {currentQuestion?.type === 'multiple_choice' && (
                <div className="space-y-3">
                  {(currentQuestion.options || []).map((option, index) => {
                    const letter = String.fromCharCode(65 + index)
                    const selected = answers[currentQuestion.question_id]?.split(',') || []
                    return (
                      <label
                        key={index}
                        className={`flex items-center gap-3 p-4 border-2 rounded-2xl cursor-pointer transition-all ${
                          selected.includes(letter)
                            ? 'border-rose-400 bg-rose-50'
                            : 'border-gray-100 hover:border-gray-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(letter)}
                          onChange={() => handleMultipleChoice(currentQuestion.question_id, letter)}
                          className="w-4 h-4 text-rose-500 rounded"
                        />
                        <span className="font-medium text-gray-500">{letter}.</span>
                        <span>{option}</span>
                      </label>
                    )
                  })}
                </div>
              )}

              {currentQuestion?.type === 'text' && (
                <textarea
                  value={answers[currentQuestion.question_id] || ''}
                  onChange={(e) => handleAnswer(currentQuestion.question_id, e.target.value)}
                  placeholder="请输入您的答案..."
                  rows={6}
                  className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none resize-none"
                />
              )}

              <div className="flex items-center justify-between mt-6">
                <button
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="flex items-center gap-2 px-4 py-2 text-gray-400 hover:text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <FiChevronLeft className="w-4 h-4" />
                  上一题
                </button>

                <button
                  onClick={() => toggleFlag(currentQuestion.question_id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-2xl transition-colors ${
                    flagged.has(currentQuestion.question_id)
                      ? 'bg-amber-50 text-amber-500'
                      : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                  }`}
                >
                  <FiFlag className={`w-4 h-4 ${flagged.has(currentQuestion.question_id) ? 'fill-current' : ''}`} />
                  {flagged.has(currentQuestion.question_id) ? '取消标记' : '标记'}
                </button>

                <button
                  onClick={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  disabled={currentIndex === questions.length - 1}
                  className="flex items-center gap-2 px-4 py-2 text-gray-400 hover:text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  下一题
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm h-fit sticky top-36">
          <h3 className="font-semibold text-gray-900 mb-4">答题卡</h3>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, index) => (
              <button
                key={q.question_id}
                onClick={() => setCurrentIndex(index)}
                className={`w-10 h-10 rounded-2xl text-sm font-medium transition-all ${
                  currentIndex === index
                    ? 'bg-rose-500 text-white'
                    : answers[q.question_id]
                    ? 'bg-green-50 text-green-600'
                    : flagged.has(q.question_id)
                    ? 'bg-amber-50 text-amber-500'
                    : 'bg-gray-50 text-gray-400 hover:bg-gray-100'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-2 text-sm text-gray-400">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-50 rounded" />
              <span>已答</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-amber-50 rounded" />
              <span>已标记</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-50 rounded" />
              <span>未答</span>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-lg max-w-sm w-full mx-4"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-2">确认交卷</h3>
              <p className="text-gray-400 mb-2">
                您已答 {Object.keys(answers).length} / {questions.length} 题
              </p>
              {flagged.size > 0 && (
                <p className="text-amber-500 mb-4 text-sm">
                  还有 {flagged.size} 题已标记，请确认是否需要检查。
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 py-2 border border-gray-200 rounded-2xl text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  继续答题
                </button>
                <button
                  onClick={handleSubmit}
                  className="flex-1 py-2 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors font-medium"
                >
                  确认交卷
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
