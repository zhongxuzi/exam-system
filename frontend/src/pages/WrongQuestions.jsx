import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiXCircle, FiRefreshCw, FiBook, FiCheck } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockWrongQuestions = [
  {
    id: 1,
    questionId: 1,
    content: 'HTTP 状态码 500 表示什么？',
    type: 'single_choice',
    options: ['服务器错误', '未找到资源', '请求成功', '重定向'],
    correctAnswer: 'A',
    userAnswer: 'B',
    difficulty: 'easy',
    tags: ['Web', 'HTTP'],
    examName: 'Web开发基础测试',
    wrongCount: 2,
    lastWrongAt: '2024-01-15 10:30',
    notes: ''
  },
  {
    id: 2,
    questionId: 2,
    content: 'SQL 中用于删除表的命令是？',
    type: 'single_choice',
    options: ['DELETE TABLE', 'DROP TABLE', 'REMOVE TABLE', 'DESTROY TABLE'],
    correctAnswer: 'B',
    userAnswer: 'A',
    difficulty: 'easy',
    tags: ['SQL', '数据库'],
    examName: '数据库期中考试',
    wrongCount: 1,
    lastWrongAt: '2024-01-14 15:20',
    notes: ''
  },
  {
    id: 3,
    questionId: 3,
    content: '请解释什么是闭包（Closure）？',
    type: 'text',
    correctAnswer: '闭包是指有权访问另一个函数作用域中变量的函数。',
    userAnswer: '函数嵌套',
    difficulty: 'medium',
    tags: ['JavaScript', '函数'],
    examName: 'JavaScript进阶测试',
    wrongCount: 3,
    lastWrongAt: '2024-01-13 09:45',
    notes: '需要理解作用域链的概念'
  },
]

const difficultyMap = {
  easy: { label: '简单', color: 'bg-green-100 text-green-700' },
  medium: { label: '中等', color: 'bg-yellow-100 text-yellow-700' },
  hard: { label: '困难', color: 'bg-red-100 text-red-700' },
}

export default function WrongQuestions() {
  const [wrongQuestions, setWrongQuestions] = useState(mockWrongQuestions)
  const [selectedTag, setSelectedTag] = useState('')
  const [showRetry, setShowRetry] = useState(false)
  const [retryQuestions, setRetryQuestions] = useState([])
  const [retryIndex, setRetryIndex] = useState(0)
  const [retryAnswer, setRetryAnswer] = useState('')

  const allTags = [...new Set(wrongQuestions.flatMap(q => q.tags))]

  const filteredQuestions = selectedTag
    ? wrongQuestions.filter(q => q.tags.includes(selectedTag))
    : wrongQuestions

  const startRetry = () => {
    const questions = [...filteredQuestions].sort(() => Math.random() - 0.5).slice(0, 5)
    setRetryQuestions(questions)
    setRetryIndex(0)
    setRetryAnswer('')
    setShowRetry(true)
  }

  const handleRetryAnswer = () => {
    const current = retryQuestions[retryIndex]
    if (!current) return

    const isCorrect = current.type === 'single_choice'
      ? retryAnswer === current.correctAnswer
      : retryAnswer.trim().toLowerCase().includes(current.correctAnswer.toLowerCase())

    if (isCorrect) {
      toast.success('回答正确！')
    } else {
      toast.error(`回答错误，正确答案是：${current.correctAnswer}`)
    }

    if (retryIndex < retryQuestions.length - 1) {
      setRetryIndex(prev => prev + 1)
      setRetryAnswer('')
    } else {
      toast.success('重练完成！')
      setShowRetry(false)
    }
  }

  const addNote = (id, note) => {
    setWrongQuestions(prev =>
      prev.map(q => q.id === id ? { ...q, notes: note } : q)
    )
    toast.success('笔记已保存')
  }

  if (showRetry && retryQuestions.length > 0) {
    const current = retryQuestions[retryIndex]
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">错题重练</h2>
            <span className="text-sm text-gray-500">
              {retryIndex + 1} / {retryQuestions.length}
            </span>
          </div>

          <div className="mb-4">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyMap[current.difficulty].color}`}>
              {difficultyMap[current.difficulty].label}
            </span>
          </div>

          <h3 className="text-lg font-medium text-gray-900 mb-4">{current.content}</h3>

          {current.type === 'single_choice' && (
            <div className="space-y-3 mb-6">
              {current.options.map((option, index) => (
                <label
                  key={index}
                  className={`flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                    retryAnswer === String.fromCharCode(65 + index)
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="retry-answer"
                    checked={retryAnswer === String.fromCharCode(65 + index)}
                    onChange={() => setRetryAnswer(String.fromCharCode(65 + index))}
                    className="w-4 h-4 text-primary-600"
                  />
                  <span className="font-medium">{String.fromCharCode(65 + index)}.</span>
                  <span>{option}</span>
                </label>
              ))}
            </div>
          )}

          {current.type === 'text' && (
            <textarea
              value={retryAnswer}
              onChange={(e) => setRetryAnswer(e.target.value)}
              placeholder="请输入您的答案..."
              rows={4}
              className="w-full p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none mb-6"
            />
          )}

          <div className="flex gap-3">
            <button
              onClick={() => setShowRetry(false)}
              className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              退出重练
            </button>
            <button
              onClick={handleRetryAnswer}
              disabled={!retryAnswer}
              className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {retryIndex < retryQuestions.length - 1 ? '下一题' : '完成'}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">错题本</h1>
        <div className="flex items-center gap-4">
          <span className="text-gray-500">共 {wrongQuestions.length} 题</span>
          <button
            onClick={startRetry}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <FiRefreshCw className="w-4 h-4" />
            错题重练
          </button>
        </div>
      </div>

      {/* 标签筛选 */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSelectedTag('')}
          className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
            !selectedTag
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100'
          }`}
        >
          全部
        </button>
        {allTags.map((tag) => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              selectedTag === tag
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* 错题列表 */}
      <div className="space-y-4">
        {filteredQuestions.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white rounded-xl p-6 shadow-sm"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyMap[item.difficulty].color}`}>
                    {difficultyMap[item.difficulty].label}
                  </span>
                  <span className="text-sm text-gray-500">{item.examName}</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">{item.content}</h3>
              </div>
              <span className="text-sm text-gray-500">错误 {item.wrongCount} 次</span>
            </div>

            {item.options && (
              <div className="grid grid-cols-2 gap-2 mb-4">
                {item.options.map((option, i) => {
                  const letter = String.fromCharCode(65 + i)
                  const isCorrect = letter === item.correctAnswer
                  const isWrong = letter === item.userAnswer
                  return (
                    <div
                      key={i}
                      className={`p-3 rounded-lg text-sm ${
                        isCorrect ? 'bg-green-100 text-green-700' :
                        isWrong ? 'bg-red-100 text-red-700' :
                        'bg-gray-50 text-gray-600'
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
              {item.tags.map((tag) => (
                <span key={tag} className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs">
                  {tag}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="添加笔记..."
                defaultValue={item.notes}
                onBlur={(e) => addNote(item.id, e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-sm"
              />
            </div>
          </motion.div>
        ))}
      </div>

      {wrongQuestions.length === 0 && (
        <div className="text-center py-12">
          <FiXCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无错题</p>
        </div>
      )}
    </div>
  )
}