import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiSearch, FiFilter, FiPlus, FiHeart, FiEdit2, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockQuestions = [
  {
    id: 1,
    content: '下列哪个是 Python 的内置数据类型？',
    type: 'single_choice',
    options: ['Array', 'List', 'Vector', 'LinkedList'],
    answer: 'B',
    difficulty: 'easy',
    knowledge_points: ['Python基础', '数据类型'],
    tags: ['Python', '基础']
  },
  {
    id: 2,
    content: 'HTTP 状态码 404 表示什么？',
    type: 'single_choice',
    options: ['服务器错误', '未找到资源', '请求成功', '重定向'],
    answer: 'B',
    difficulty: 'easy',
    knowledge_points: ['HTTP协议'],
    tags: ['Web', 'HTTP']
  },
  {
    id: 3,
    content: '请解释什么是闭包（Closure）？',
    type: 'text',
    answer: '闭包是指有权访问另一个函数作用域中变量的函数。',
    difficulty: 'medium',
    knowledge_points: ['JavaScript', '函数'],
    tags: ['JavaScript', '进阶']
  },
  {
    id: 4,
    content: '以下哪些是合法的 CSS 选择器？',
    type: 'multiple_choice',
    options: ['.class', '#id', '*element', ':hover'],
    answer: 'A,B,D',
    difficulty: 'medium',
    knowledge_points: ['CSS', '选择器'],
    tags: ['CSS', '前端']
  },
]

const difficultyMap = {
  easy: { label: '简单', color: 'bg-green-100 text-green-700' },
  medium: { label: '中等', color: 'bg-yellow-100 text-yellow-700' },
  hard: { label: '困难', color: 'bg-red-100 text-red-700' },
}

const typeMap = {
  single_choice: '单选题',
  multiple_choice: '多选题',
  text: '问答题',
  code: '编程题',
}

export default function QuestionBank() {
  const [questions, setQuestions] = useState(mockQuestions)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [favorites, setFavorites] = useState(new Set())

  const filteredQuestions = questions.filter(q => {
    const matchSearch = q.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       q.tags.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()))
    const matchDifficulty = !selectedDifficulty || q.difficulty === selectedDifficulty
    const matchType = !selectedType || q.type === selectedType
    return matchSearch && matchDifficulty && matchType
  })

  const toggleFavorite = (questionId) => {
    setFavorites(prev => {
      const newFavorites = new Set(prev)
      if (newFavorites.has(questionId)) {
        newFavorites.delete(questionId)
        toast.success('已取消收藏')
      } else {
        newFavorites.add(questionId)
        toast.success('已收藏')
      }
      return newFavorites
    })
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">题库管理</h1>
        <button className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors">
          <FiPlus className="w-4 h-4" />
          添加题目
        </button>
      </div>

      {/* 搜索和筛选 */}
      <div className="bg-white rounded-xl p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索题目内容或标签..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            />
          </div>
          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          >
            <option value="">所有难度</option>
            <option value="easy">简单</option>
            <option value="medium">中等</option>
            <option value="hard">困难</option>
          </select>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          >
            <option value="">所有题型</option>
            <option value="single_choice">单选题</option>
            <option value="multiple_choice">多选题</option>
            <option value="text">问答题</option>
            <option value="code">编程题</option>
          </select>
        </div>
      </div>

      {/* 题目列表 */}
      <div className="space-y-4">
        {filteredQuestions.map((question, index) => (
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyMap[question.difficulty].color}`}>
                    {difficultyMap[question.difficulty].label}
                  </span>
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                    {typeMap[question.type]}
                  </span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">{question.content}</h3>
                {question.options && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {question.options.map((option, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
                        <span className="font-medium">{String.fromCharCode(65 + i)}.</span>
                        {option}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  {question.tags.map((tag) => (
                    <span key={tag} className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button
                  onClick={() => toggleFavorite(question.id)}
                  className={`p-2 rounded-lg transition-colors ${
                    favorites.has(question.id)
                      ? 'text-pink-500 bg-pink-50'
                      : 'text-gray-400 hover:text-pink-500 hover:bg-pink-50'
                  }`}
                >
                  <FiHeart className={`w-5 h-5 ${favorites.has(question.id) ? 'fill-current' : ''}`} />
                </button>
                <button className="p-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                  <FiEdit2 className="w-5 h-5" />
                </button>
                <button className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                  <FiTrash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredQuestions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">没有找到匹配的题目</p>
        </div>
      )}
    </div>
  )
}