import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiMap, FiSearch, FiBookOpen, FiX, FiActivity, FiZap } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'

const masteryToLabel = (level) => {
  if (level >= 80) return { label: '已掌握', bg: 'bg-green-100', text: 'text-green-700', bar: 'bg-green-500' }
  if (level >= 60) return { label: '学习中', bg: 'bg-yellow-100', text: 'text-yellow-700', bar: 'bg-yellow-500' }
  return { label: '薄弱', bg: 'bg-red-100', text: 'text-red-700', bar: 'bg-red-500' }
}

export default function KnowledgePoints() {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [view, setView] = useState('grid')
  const [loading, setLoading] = useState(true)
  const [points, setPoints] = useState([])
  const [mapData, setMapData] = useState({ nodes: [], edges: [] })

  const [selected, setSelected] = useState(null)
  const [questions, setQuestions] = useState([])
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [recommendations, setRecommendations] = useState([])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [kpRes, mapRes] = await Promise.allSettled([
        api.get('/knowledge-points/'),
        api.get('/knowledge-points/map')
      ])
      if (kpRes.status === 'fulfilled') setPoints(Array.isArray(kpRes.value.data) ? kpRes.value.data : [])
      if (mapRes.status === 'fulfilled') setMapData(mapRes.value.data || { nodes: [], edges: [] })
    } catch (e) {
      // handled
    } finally {
      setLoading(false)
    }
  }

  const openQuestions = async (kp) => {
    setSelected(kp)
    setQuestions([])
    setQuestionsLoading(true)
    try {
      const res = await api.get(`/knowledge-points/${encodeURIComponent(kp.name)}/questions`)
      setQuestions(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      // handled
    } finally {
      setQuestionsLoading(false)
    }
  }

  const closeModal = () => {
    setSelected(null)
    setQuestions([])
  }

  const loadRecommend = async () => {
    try {
      const res = await api.get('/knowledge-points/recommend')
      setRecommendations(res.data || [])
    } catch (e) {}
  }

  const filtered = points.filter(kp => {
    if (searchTerm && !kp.name.includes(searchTerm)) return false
    if (statusFilter !== 'all') {
      const level = kp.mastery_level ?? 0
      if (statusFilter === 'mastered' && level < 80) return false
      if (statusFilter === 'learning' && (level < 60 || level >= 80)) return false
      if (statusFilter === 'weak' && level >= 60) return false
    }
    return true
  })

  const stats = {
    total: points.length,
    mastered: points.filter(k => (k.mastery_level ?? 0) >= 80).length,
    learning: points.filter(k => (k.mastery_level ?? 0) >= 60 && (k.mastery_level ?? 0) < 80).length,
    weak: points.filter(k => (k.mastery_level ?? 0) < 60).length
  }

  // 简易节点布局：圆形分布
  const layoutNodes = () => {
    const nodes = mapData.nodes || []
    if (nodes.length === 0) return []
    const cx = 400, cy = 200, r = 150
    return nodes.map((n, i) => {
      const angle = (i / nodes.length) * Math.PI * 2
      return {
        ...n,
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle)
      }
    })
  }

  const laidNodes = layoutNodes()
  const nodeMap = Object.fromEntries(laidNodes.map(n => [n.id, n]))

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">知识点管理</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView('grid')}
            className={`px-4 py-2 rounded-lg text-sm ${view === 'grid' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 border'}`}
          >
            网格视图
          </button>
          <button
            onClick={() => setView('map')}
            className={`px-4 py-2 rounded-lg text-sm ${view === 'map' ? 'bg-primary-600 text-white' : 'bg-white text-gray-600 border'}`}
          >
            地图视图
          </button>
        </div>
      </div>

      {/* 统计概览 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
          <p className="text-sm text-gray-500">总知识点</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-green-600">{stats.mastered}</p>
          <p className="text-sm text-gray-500">已掌握</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-yellow-600">{stats.learning}</p>
          <p className="text-sm text-gray-500">学习中</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm text-center">
          <p className="text-2xl font-bold text-red-600">{stats.weak}</p>
          <p className="text-sm text-gray-500">薄弱</p>
        </div>
      </div>

      {/* 搜索和筛选 */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜索知识点..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          <option value="all">全部状态</option>
          <option value="mastered">已掌握</option>
          <option value="learning">学习中</option>
          <option value="weak">薄弱</option>
        </select>
      </div>

      {/* 地图视图 */}
      {view === 'map' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <FiMap className="w-5 h-5 text-primary-600" /> 知识点关联图谱
          </h2>
          {laidNodes.length === 0 ? (
            <p className="text-center text-gray-400 py-16">暂无图谱数据</p>
          ) : (
            <div className="relative w-full overflow-auto bg-gray-50 rounded-lg">
              <svg width="800" height="400" className="w-full">
                {/* 连线 */}
                {(mapData.edges || []).map((edge, i) => {
                  const s = nodeMap[edge.source]
                  const t = nodeMap[edge.target]
                  if (!s || !t) return null
                  return (
                    <line
                      key={i}
                      x1={s.x} y1={s.y}
                      x2={t.x} y2={t.y}
                      stroke="#cbd5e1"
                      strokeWidth={Math.max(1, (edge.weight || 1))}
                    />
                  )
                })}
                {/* 节点 */}
                {laidNodes.map((n) => {
                  const size = Math.max(20, Math.min(40, (n.size || 20)))
                  return (
                    <g
                      key={n.id}
                      className="cursor-pointer"
                      onClick={() => openQuestions({ name: n.label, mastery_level: 0 })}
                    >
                      <circle cx={n.x} cy={n.y} r={size + 6} fill="#0ea5e9" opacity="0.15" />
                      <circle cx={n.x} cy={n.y} r={size} fill="#0ea5e9" />
                      <text
                        x={n.x}
                        y={n.y + size + 16}
                        textAnchor="middle"
                        className="fill-gray-700"
                        fontSize="12"
                      >
                        {n.label}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          )}
        </motion.div>
      )}

      {/* 网格视图 */}
      {view === 'grid' && (
        <>
          {filtered.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm">
              <FiMap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">暂无匹配的知识点</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((kp, index) => {
                const level = kp.mastery_level ?? 0
                const status = masteryToLabel(level)
                return (
                  <motion.div
                    key={kp.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => openQuestions(kp)}
                    className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold text-gray-900">{kp.name}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.bg} ${status.text}`}>
                        {status.label}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">题目数量</span>
                        <span className="font-medium">{kp.question_count ?? 0} 道</span>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-gray-500">掌握度</span>
                          <span className="font-medium">{level}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${level}%` }}
                            transition={{ delay: index * 0.05 }}
                            className={`h-full rounded-full ${status.bar}`}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* 智能推荐 */}
      <div className="bg-white rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <FiZap className="w-5 h-5 text-yellow-500" /> 智能推荐
          </h2>
          <button
            onClick={loadRecommend}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm"
          >
            获取推荐
          </button>
        </div>
        {recommendations.length === 0 ? (
          <p className="text-gray-400 text-center py-4">点击"获取推荐"查看为你推荐的知识点</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recommendations.map((rec, i) => (
              <div key={i} className="p-4 bg-primary-50 rounded-lg border border-primary-100">
                <h3 className="font-medium text-gray-900">{rec.name || rec.topic || rec.title || '推荐知识点'}</h3>
                {rec.reason && <p className="text-sm text-gray-500 mt-1">{rec.reason}</p>}
                {rec.question_count != null && <p className="text-xs text-gray-400 mt-2">{rec.question_count} 道相关题目</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 题目详情弹窗 */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <FiBookOpen className="w-5 h-5 text-primary-600" />
                  {selected.name} 相关题目
                </h3>
                <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                  <FiX className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 overflow-y-auto">
                {questionsLoading ? (
                  <div className="text-center text-gray-500 py-8">加载中...</div>
                ) : questions.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">
                    <FiActivity className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                    暂无相关题目
                  </div>
                ) : (
                  <div className="space-y-3">
                    {questions.map((q) => (
                      <div key={q.question_id || q.id} className="p-4 bg-gray-50 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          {q.difficulty && (
                            <span className="text-xs px-2 py-0.5 bg-primary-100 text-primary-700 rounded">
                              难度: {q.difficulty}
                            </span>
                          )}
                          {q.type && (
                            <span className="text-xs px-2 py-0.5 bg-gray-200 text-gray-700 rounded">
                              {q.type}
                            </span>
                          )}
                        </div>
                        <p className="text-gray-800 text-sm">{q.content || q.title || '（无题面）'}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
