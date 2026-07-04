import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiMap, FiSearch } from 'react-icons/fi'
import api from '../services/api'

export default function KnowledgePoints() {
  const [knowledgePoints, setKnowledgePoints] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [view, setView] = useState('grid')
  const [loading, setLoading] = useState(true)
  const [mapData, setMapData] = useState({ nodes: [], edges: [] })

  useEffect(() => {
    fetchKnowledgePoints()
  }, [])

  const fetchKnowledgePoints = async () => {
    try {
      const [kpRes, mapRes] = await Promise.all([
        api.get('/knowledge-points'),
        api.get('/knowledge-points/map'),
      ])
      setKnowledgePoints(kpRes.data || [])
      setMapData(mapRes.data || { nodes: [], edges: [] })
    } catch (err) {
      console.error('Failed to fetch knowledge points:', err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = knowledgePoints.filter(kp => {
    if (searchTerm && !kp.name.includes(searchTerm)) return false
    return true
  })

  const stats = {
    total: knowledgePoints.length,
    mastered: knowledgePoints.filter(k => k.mastery_level >= 80).length,
    learning: knowledgePoints.filter(k => k.mastery_level >= 60 && k.mastery_level < 80).length,
    weak: knowledgePoints.filter(k => k.mastery_level < 60).length,
  }

  const getStatus = (mastery) => {
    if (mastery >= 80) return { bg: 'bg-emerald-100', text: 'text-emerald-700', label: '已掌握', color: '#22c55e' }
    if (mastery >= 60) return { bg: 'bg-amber-100', text: 'text-amber-700', label: '学习中', color: '#eab308' }
    return { bg: 'bg-rose-100', text: 'text-rose-700', label: '薄弱', color: '#ef4444' }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">知识点管理</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setView('grid')}
            className={`px-4 py-2 rounded-2xl text-sm ${view === 'grid' ? 'bg-rose-500 text-white' : 'bg-white text-gray-600 border border-gray-100'}`}
          >网格视图</button>
          <button
            onClick={() => setView('map')}
            className={`px-4 py-2 rounded-2xl text-sm ${view === 'map' ? 'bg-rose-500 text-white' : 'bg-white text-gray-600 border border-gray-100'}`}
          >地图视图</button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm text-center">
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              <p className="text-sm text-gray-500">总知识点</p>
            </div>
            <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm text-center">
              <p className="text-2xl font-bold text-emerald-600">{stats.mastered}</p>
              <p className="text-sm text-gray-500">已掌握</p>
            </div>
            <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm text-center">
              <p className="text-2xl font-bold text-amber-600">{stats.learning}</p>
              <p className="text-sm text-gray-500">学习中</p>
            </div>
            <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-sm text-center">
              <p className="text-2xl font-bold text-rose-600">{stats.weak}</p>
              <p className="text-sm text-gray-500">薄弱</p>
            </div>
          </div>

          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 z-10" />
            <input
              type="text" value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索知识点..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl bg-gray-50 focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
            />
          </div>

          {view === 'map' && mapData.nodes.length > 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">知识点关联地图</h2>
              <div className="relative h-96 bg-gray-50 rounded-2xl overflow-hidden">
                <svg className="w-full h-full">
                  {mapData.edges.slice(0, 20).map((edge, i) => {
                    const src = mapData.nodes.find(n => n.id === edge.source)
                    const tgt = mapData.nodes.find(n => n.id === edge.target)
                    if (!src || !tgt) return null
                    const sx = 100 + (mapData.nodes.indexOf(src) % 4) * 200
                    const sy = 80 + Math.floor(mapData.nodes.indexOf(src) / 4) * 120
                    const tx = 100 + (mapData.nodes.indexOf(tgt) % 4) * 200
                    const ty = 80 + Math.floor(mapData.nodes.indexOf(tgt) / 4) * 120
                    return <line key={i} x1={sx} y1={sy} x2={tx} y2={ty} stroke="#e5e7eb" strokeWidth={Math.min(edge.weight, 5)} />
                  })}
                  {mapData.nodes.slice(0, 12).map((node, i) => {
                    const x = 100 + (i % 4) * 200
                    const y = 80 + Math.floor(i / 4) * 120
                    const kp = knowledgePoints.find(k => k.name === node.id)
                    const status = kp ? getStatus(kp.mastery_level) : { color: '#9ca3af' }
                    return (
                      <g key={i}>
                        <circle cx={x} cy={y} r="25" fill={status.color} opacity="0.2" />
                        <circle cx={x} cy={y} r="16" fill={status.color} />
                        <text x={x} y={y + 40} textAnchor="middle" className="text-xs fill-gray-700">{node.id.slice(0, 8)}</text>
                      </g>
                    )
                  })}
                </svg>
              </div>
              <div className="flex items-center gap-6 mt-4 text-sm">
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-emerald-400 rounded-full" /><span>已掌握</span></div>
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-amber-400 rounded-full" /><span>学习中</span></div>
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-rose-400 rounded-full" /><span>薄弱</span></div>
              </div>
            </motion.div>
          )}

          {view === 'grid' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((kp, index) => {
                const status = getStatus(kp.mastery_level)
                return (
                  <motion.div
                    key={kp.name}
                    initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold text-gray-900">{kp.name}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.bg} ${status.text}`}>{status.label}</span>
                    </div>
                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500">题目数量</span>
                        <span className="font-medium">{kp.question_count} 道</span>
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-sm mb-1">
                          <span className="text-gray-500">掌握度</span>
                          <span className="font-medium">{Math.round(kp.mastery_level)}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${kp.mastery_level >= 80 ? 'bg-emerald-400' : kp.mastery_level >= 60 ? 'bg-amber-400' : 'bg-rose-400'}`}
                            style={{ width: `${kp.mastery_level}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}

          {filtered.length === 0 && (
            <div className="text-center py-12">
              <FiMap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">没有找到匹配的知识点</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
