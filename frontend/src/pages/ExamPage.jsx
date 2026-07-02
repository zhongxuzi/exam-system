import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FiClock, FiChevronLeft, FiChevronRight, FiFlag, FiCheck } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockExam = {
  id: 1,
  title: '数学期中考试',
  duration: 120,
  questions: [
    {
      id: 1,
      type: 'single_choice',
      content: '函数 f(x) = x² 的导数是？',
      options: ['x', '2x', 'x²', '2x²'],
      answer: 'B',
      score: 5
    },
    {
      id: 2,
      type: 'single_choice',
      content: '∫ 2x dx 等于？',
      options: ['x²', 'x² + C', '2x²', '2x² + C'],
      answer: 'B',
      score: 5
    },
    {
      id: 3,
      type: 'multiple_choice',
      content: '下列哪些是偶函数？',
      options: ['f(x) = x²', 'f(x) = x³', 'f(x) = cos(x)', 'f(x) = sin(x)'],
      answer: 'A,C',
      score: 10
    },
    {
      id: 4,
      type: 'text',
      content: '请解释拉格朗日中值定理的含义。',
      answer: '如果函数f(x)在闭区间[a,b]上连续，在开区间(a,b)上可导，那么在(a,b)内至少存在一点ξ，使得f\'(ξ) = (f(b)-f(a))/(b-a)',
      score: 15
    },
    {
      id: 5,
      type: 'single_choice',
      content: 'lim(x→0) sin(x)/x 等于？',
      options: ['0', '1', '∞', '不存在'],
      answer: 'B',
      score: 5
    },
  ]
}

export default function ExamPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [exam] = useState(mockExam)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState(new Set())
  const [timeLeft, setTimeLeft] = useState(exam.duration * 60)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const currentQuestion = exam.questions[currentIndex]

  // 倒计时
  useEffect(() => {
    if (timeLeft <= 0) {
      handleSubmit()
      return
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft])

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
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
      if (newFlagged.has(questionId)) {
        newFlagged.delete(questionId)
      } else {
        newFlagged.add(questionId)
      }
      return newFlagged
    })
  }

  const handleSubmit = useCallback(() => {
    setIsSubmitted(true)
    setShowConfirm(false)

    // 计算得分
    let score = 0
    exam.questions.forEach(q => {
      if (answers[q.id] === q.answer) {
        score += q.score
      }
    })

    toast.success(`考试完成！得分：${score}分`)
  }, [exam.questions, answers])

  if (isSubmitted) {
    return (
      <div className="max-w-2xl mx-auto text-center py-12">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <FiCheck className="w-12 h-12 text-green-600" />
        </motion.div>
        <h1 className="text-3xl font-bold text-gray-900 mb-4">考试已提交</h1>
        <p className="text-gray-600 mb-8">您的答案已成功提交，请等待批改结果。</p>
        <button
          onClick={() => navigate('/exams')}
          className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          返回考试列表
        </button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* 顶部栏 */}
      <div className="bg-white rounded-xl p-4 mb-4 flex items-center justify-between sticky top-20 z-10">
        <h1 className="text-lg font-semibold text-gray-900">{exam.title}</h1>
        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
            timeLeft < 300 ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
          }`}>
            <FiClock className="w-4 h-4" />
            <span className="font-mono">{formatTime(timeLeft)}</span>
          </div>
          <button
            onClick={() => setShowConfirm(true)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            交卷
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* 题目区域 */}
        <div className="lg:col-span-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-xl p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500">
                  第 {currentIndex + 1} 题 / 共 {exam.questions.length} 题
                </span>
                <span className="text-sm text-gray-500">
                  {currentQuestion.score} 分
                </span>
              </div>

              <h2 className="text-lg font-medium text-gray-900 mb-6">
                {currentQuestion.content}
              </h2>

              {/* 选项 */}
              {currentQuestion.type === 'single_choice' && (
                <div className="space-y-3">
                  {currentQuestion.options.map((option, index) => (
                    <label
                      key={index}
                      className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                        answers[currentQuestion.id] === String.fromCharCode(65 + index)
                          ? 'border-primary-500 bg-primary-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        checked={answers[currentQuestion.id] === String.fromCharCode(65 + index)}
                        onChange={() => handleAnswer(currentQuestion.id, String.fromCharCode(65 + index))}
                        className="w-4 h-4 text-primary-600"
                      />
                      <span className="font-medium">{String.fromCharCode(65 + index)}.</span>
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'multiple_choice' && (
                <div className="space-y-3">
                  {currentQuestion.options.map((option, index) => {
                    const letter = String.fromCharCode(65 + index)
                    const selected = answers[currentQuestion.id]?.split(',') || []
                    return (
                      <label
                        key={index}
                        className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          selected.includes(letter)
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(letter)}
                          onChange={() => handleMultipleChoice(currentQuestion.id, letter)}
                          className="w-4 h-4 text-primary-600 rounded"
                        />
                        <span className="font-medium">{letter}.</span>
                        <span>{option}</span>
                      </label>
                    )
                  })}
                </div>
              )}

              {currentQuestion.type === 'text' && (
                <textarea
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswer(currentQuestion.id, e.target.value)}
                  placeholder="请输入您的答案..."
                  rows={6}
                  className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
                />
              )}

              {/* 导航按钮 */}
              <div className="flex items-center justify-between mt-6">
                <button
                  onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FiChevronLeft className="w-4 h-4" />
                  上一题
                </button>

                <button
                  onClick={() => toggleFlag(currentQuestion.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    flagged.has(currentQuestion.id)
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  <FiFlag className={`w-4 h-4 ${flagged.has(currentQuestion.id) ? 'fill-current' : ''}`} />
                  {flagged.has(currentQuestion.id) ? '取消标记' : '标记'}
                </button>

                <button
                  onClick={() => setCurrentIndex(prev => Math.min(exam.questions.length - 1, prev + 1))}
                  disabled={currentIndex === exam.questions.length - 1}
                  className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  下一题
                  <FiChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* 答题卡 */}
        <div className="bg-white rounded-xl p-4 h-fit sticky top-36">
          <h3 className="font-semibold text-gray-900 mb-4">答题卡</h3>
          <div className="grid grid-cols-5 gap-2">
            {exam.questions.map((q, index) => (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(index)}
                className={`w-10 h-10 rounded-lg text-sm font-medium transition-all ${
                  currentIndex === index
                    ? 'bg-primary-600 text-white'
                    : answers[q.id]
                    ? 'bg-green-100 text-green-700'
                    : flagged.has(q.id)
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {index + 1}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-2 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-100 rounded" />
              <span>已答</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-100 rounded" />
              <span>已标记</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-100 rounded" />
              <span>未答</span>
            </div>
          </div>
        </div>
      </div>

      {/* 确认对话框 */}
      <AnimatePresence>
        {showConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-xl p-6 max-w-sm w-full mx-4"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-2">确认交卷</h3>
              <p className="text-gray-600 mb-2">
                您已答 {Object.keys(answers).length} / {exam.questions.length} 题
              </p>
              {flagged.size > 0 && (
                <p className="text-yellow-600 mb-4">
                  还有 {flagged.size} 题已标记，请确认是否需要检查。
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  继续答题
                </button>
                <button
                  onClick={handleSubmit}
                  className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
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