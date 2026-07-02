import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiHeart, FiTrash2, FiBook } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockFavorites = [
  {
    id: 1,
    questionId: 1,
    content: '下列哪个是 Python 的内置数据类型？',
    type: 'single_choice',
    difficulty: 'easy',
    tags: ['Python', '基础'],
    createdAt: '2024-01-15 10:30'
  },
  {
    id: 2,
    questionId: 3,
    content: '请解释什么是闭包（Closure）？',
    type: 'text',
    difficulty: 'medium',
    tags: ['JavaScript', '进阶'],
    createdAt: '2024-01-14 15:20'
  },
  {
    id: 3,
    questionId: 4,
    content: '以下哪些是合法的 CSS 选择器？',
    type: 'multiple_choice',
    difficulty: 'medium',
    tags: ['CSS', '前端'],
    createdAt: '2024-01-13 09:45'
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

export default function Favorites() {
  const [favorites, setFavorites] = useState(mockFavorites)
  const [sortBy, setSortBy] = useState('time')

  const sortedFavorites = [...favorites].sort((a, b) => {
    if (sortBy === 'time') return new Date(b.createdAt) - new Date(a.createdAt)
    if (sortBy === 'difficulty') {
      const order = { easy: 1, medium: 2, hard: 3 }
      return order[a.difficulty] - order[b.difficulty]
    }
    return 0
  })

  const removeFavorite = (id) => {
    setFavorites(prev => prev.filter(f => f.id !== id))
    toast.success('已取消收藏')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">我的收藏</h1>
        <span className="text-gray-500">共 {favorites.length} 题</span>
      </div>

      {/* 排序 */}
      <div className="flex gap-2">
        <button
          onClick={() => setSortBy('time')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            sortBy === 'time'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100'
          }`}
        >
          按时间
        </button>
        <button
          onClick={() => setSortBy('difficulty')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            sortBy === 'difficulty'
              ? 'bg-primary-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100'
          }`}
        >
          按难度
        </button>
      </div>

      {/* 收藏列表 */}
      <div className="space-y-4">
        {sortedFavorites.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyMap[item.difficulty].color}`}>
                    {difficultyMap[item.difficulty].label}
                  </span>
                  <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">
                    {typeMap[item.type]}
                  </span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">{item.content}</h3>
                <div className="flex items-center gap-2 mb-2">
                  {item.tags.map((tag) => (
                    <span key={tag} className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs">
                      {tag}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-gray-500">收藏于 {item.createdAt}</p>
              </div>
              <div className="flex items-center gap-2 ml-4">
                <button className="p-2 text-pink-500 bg-pink-50 rounded-lg">
                  <FiHeart className="w-5 h-5 fill-current" />
                </button>
                <button
                  onClick={() => removeFavorite(item.id)}
                  className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <FiTrash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {favorites.length === 0 && (
        <div className="text-center py-12">
          <FiHeart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无收藏题目</p>
        </div>
      )}
    </div>
  )
}