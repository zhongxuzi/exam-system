import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiHeart, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'

const difficultyMap = {
  easy: { label: '简单', color: 'bg-green-50 text-green-600' },
  medium: { label: '中等', color: 'bg-amber-50 text-amber-600' },
  hard: { label: '困难', color: 'bg-red-50 text-red-500' },
}

const typeMap = {
  single_choice: '单选题',
  multiple_choice: '多选题',
  text: '问答题',
  code: '编程题',
}

export default function Favorites() {
  const [favorites, setFavorites] = useState([])
  const [questions, setQuestions] = useState({})
  const [sortBy, setSortBy] = useState('time')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchFavorites()
  }, [])

  const fetchFavorites = async () => {
    try {
      const res = await api.get('/favorites')
      const favs = res.data || []
      setFavorites(favs)
      const questionIds = favs.map(f => f.question_id)
      if (questionIds.length > 0) {
        const qRes = await api.get('/questions', { params: { limit: 100 } })
        const qMap = {}
        ;(qRes.data || []).forEach(q => {
          qMap[q.question_id] = q
        })
        setQuestions(qMap)
      }
    } catch (err) {
      console.error('Failed to fetch favorites:', err)
    } finally {
      setLoading(false)
    }
  }

  const removeFavorite = async (favoriteId) => {
    try {
      await api.delete(`/favorites/${favoriteId}`)
      setFavorites(prev => prev.filter(f => f.favorite_id !== favoriteId))
      toast.success('已取消收藏')
    } catch (err) {
      toast.error('操作失败')
    }
  }

  const sortedFavorites = [...favorites].sort((a, b) => {
    if (sortBy === 'time') return new Date(b.created_at) - new Date(a.created_at)
    if (sortBy === 'difficulty') {
      const order = { easy: 1, medium: 2, hard: 3 }
      const qa = questions[a.question_id]
      const qb = questions[b.question_id]
      return order[(qa?.difficulty || 'medium')] - order[(qb?.difficulty || 'medium')]
    }
    return 0
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">我的收藏</h1>
        <span className="text-gray-400 text-sm">共 {favorites.length} 题</span>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setSortBy('time')}
          className={`px-4 py-2 rounded-2xl text-sm font-medium transition-colors ${
            sortBy === 'time' ? 'bg-rose-500 text-white' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'
          }`}
        >
          按时间
        </button>
        <button
          onClick={() => setSortBy('difficulty')}
          className={`px-4 py-2 rounded-2xl text-sm font-medium transition-colors ${
            sortBy === 'difficulty' ? 'bg-rose-500 text-white' : 'bg-white text-gray-400 border border-gray-100 hover:bg-gray-50'
          }`}
        >
          按难度
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiHeart className="w-6 h-6" />
          </div>
          加载中...
        </div>
      ) : favorites.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiHeart className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-gray-400">暂无收藏题目</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedFavorites.map((item, index) => {
            const q = questions[item.question_id]
            if (!q) return null
            return (
              <motion.div
                key={item.favorite_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${difficultyMap[q.difficulty]?.color || 'bg-gray-50 text-gray-500'}`}>
                        {difficultyMap[q.difficulty]?.label || q.difficulty}
                      </span>
                      <span className="px-2 py-1 bg-gray-50 text-gray-400 rounded-full text-xs">
                        {typeMap[q.type] || q.type}
                      </span>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">{q.content}</h3>
                    <div className="flex items-center gap-2 mb-2">
                      {(q.tags || []).map((tag) => (
                        <span key={tag} className="px-2 py-1 bg-rose-50 text-rose-500 rounded-full text-xs">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <p className="text-sm text-gray-400">收藏于 {new Date(item.created_at).toLocaleString('zh-CN')}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button className="p-2 text-rose-500 bg-rose-50 rounded-full">
                      <FiHeart className="w-5 h-5 fill-current" />
                    </button>
                    <button
                      onClick={() => removeFavorite(item.favorite_id)}
                      className="p-2 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-full transition-colors"
                    >
                      <FiTrash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
