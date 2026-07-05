import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiHeart, FiTag } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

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

export default function Favorites() {
  const [favorites, setFavorites] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    load()
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/favorites/')
      setFavorites(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally {
      setLoading(false)
    }
  }

  const remove = async (fav) => {
    try {
      await api.delete(`/favorites/${fav.favorite_id}`)
      setFavorites(prev => prev.filter(f => f.favorite_id !== fav.favorite_id))
      toast.success('已取消收藏')
    } catch (e) {}
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">我的收藏</h1>

      {loading ? (
        <LoadingSpinner />
      ) : favorites.length === 0 ? (
        <EmptyState title="暂无收藏" description="收藏的题目会显示在这里" />
      ) : (
        <div className="space-y-3">
          {favorites.map((fav, idx) => {
            const q = fav.question || {}
            return (
              <motion.div
                key={fav.favorite_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.03 }}
                className="bg-white rounded-lg shadow p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="px-2 py-0.5 text-xs bg-primary-50 text-primary-700 rounded">
                        {typeLabel[q.type] || q.type}
                      </span>
                      <span className={`px-2 py-0.5 text-xs rounded ${difficultyColor[q.difficulty] || 'bg-gray-100 text-gray-700'}`}>
                        {difficultyLabel[q.difficulty] || q.difficulty}
                      </span>
                      {(q.knowledge_points || []).map(kp => (
                        <span key={kp} className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded flex items-center gap-1">
                          <FiTag className="w-3 h-3" /> {kp}
                        </span>
                      ))}
                    </div>
                    <p className="text-gray-900 whitespace-pre-wrap">{q.content}</p>
                    {q.options && q.options.length > 0 && (
                      <div className="mt-2 space-y-1 text-sm text-gray-600">
                        {q.options.map((opt, i) => (
                          <div key={i}>{String.fromCharCode(65 + i)}. {opt}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => remove(fav)}
                    className="p-2 rounded-lg bg-pink-50 text-pink-600 border border-pink-200 hover:bg-pink-100 transition-colors flex items-center gap-1 text-sm"
                    title="取消收藏"
                  >
                    <FiHeart className="w-4 h-4 fill-current" />
                    取消收藏
                  </button>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}
