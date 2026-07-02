import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiMap, FiBookOpen, FiTarget, FiChevronRight, FiSearch } from 'react-icons/fi'

const mockKnowledgePoints = [
  { id: 1, name: '函数与导数', category: '数学', questionCount: 45, mastery: 85, status: 'mastered' },
  { id: 2, name: '三角函数', category: '数学', questionCount: 38, mastery: 72, status: 'learning' },
  { id: 3, name: '数列', category: '数学', questionCount: 32, mastery: 68, status: 'learning' },
  { id: 4, name: '立体几何', category: '数学', questionCount: 28, mastery: 90, status: 'mastered' },
  { id: 5, name: '概率统计', category: '数学', questionCount: 25, mastery: 55, status: 'weak' },
  { id: 6, name: '解析几何', category: '数学', questionCount: 42, mastery: 45, status: 'weak' },
  { id: 7, name: '时态语态', category: '英语', questionCount: 35, mastery: 78, status: 'learning' },
  { id: 8, name: '阅读理解', category: '英语', questionCount: 50, mastery: 82, status: 'mastered' },
  { id: 9, name: '完形填空', category: '英语', questionCount: 30, mastery: 65, status: 'learning' },
  { id: 10, name: '力学', category: '物理', questionCount: 40, mastery: 70, status: 'learning' },
  { id: 11, name: '电磁学', category: '物理', questionCount: 35, mastery: 58, status: 'weak' },
  { id: 12, name: '光学', category: '物理', questionCount: 20, mastery: 88, status: 'mastered' },
]

const statusColors = {
  mastered: { bg: 'bg-green-100', text: 'text-green-700', label: '已掌握' },
  learning: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: '学习中' },
  weak: { bg: 'bg-red-100', text: 'text-red-700', label: '薄弱' }
}

export default function KnowledgePoints() {
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [view, setView] = useState('grid') // grid or map

  const categories = ['all', ...new Set(mockKnowledgePoints.map(kp => kp.category))]

  const filtered = mockKnowledgePoints.filter(kp => {
    if (searchTerm && !kp.name.includes(searchTerm)) return false
    if (categoryFilter !== 'all' && kp.category !== categoryFilter) return false
    if (statusFilter !== 'all' && kp.status !== statusFilter) return false
    return true
  })

  const stats = {
    total: mockKnowledgePoints.length,
    mastered: mockKnowledgePoints.filter(k => k.status === 'mastered').length,
    learning: mockKnowledgePoints.filter(k => k.status === 'learning').length,
    weak: mockKnowledgePoints.filter(k => k.status === 'weak').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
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
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
        >
          {categories.map(c => (
            <option key={c} value={c}>{c === 'all' ? '全部科目' : c}</option>
          ))}
        </select>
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

      {/* 知识点地图视图 */}
      {view === 'map' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-xl p-8 shadow-sm"
        >
          <h2 className="text-lg font-semibold mb-4">知识点关联地图</h2>
          <div className="relative h-96 bg-gray-50 rounded-lg overflow-hidden">
            {/* 简化的知识图谱可视化 */}
            <svg className="w-full h-full">
              {/* 连线 */}
              <line x1="200" y1="100" x2="350" y2="200" stroke="#e5e7eb" strokeWidth="2" />
              <line x1="200" y1="100" x2="150" y2="250" stroke="#e5e7eb" strokeWidth="2" />
              <line x1="350" y1="200" x2="500" y2="150" stroke="#e5e7eb" strokeWidth="2" />
              <line x1="350" y1="200" x2="400" y2="350" stroke="#e5e7eb" strokeWidth="2" />
              <line x1="150" y1="250" x2="300" y2="350" stroke="#e5e7eb" strokeWidth="2" />
              
              {/* 节点 */}
              {[
                { x: 200, y: 100, name: '函数与导数', color: '#22c55e' },
                { x: 350, y: 200, name: '三角函数', color: '#eab308' },
                { x: 500, y: 150, name: '数列', color: '#eab308' },
                { x: 150, y: 250, name: '立体几何', color: '#22c55e' },
                { x: 400, y: 350, name: '概率统计', color: '#ef4444' },
                { x: 300, y: 350, name: '解析几何', color: '#ef4444' },
              ].map((node, i) => (
                <g key={i}>
                  <circle cx={node.x} cy={node.y} r="30" fill={node.color} opacity="0.2" />
                  <circle cx={node.x} cy={node.y} r="20" fill={node.color} />
                  <text x={node.x} y={node.y + 45} textAnchor="middle" className="text-xs fill-gray-700">
                    {node.name}
                  </text>
                </g>
              ))}
            </svg>
          </div>
          <div className="flex items-center gap-6 mt-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded-full" />
              <span>已掌握</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded-full" />
              <span>学习中</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded-full" />
              <span>薄弱</span>
            </div>
          </div>
        </motion.div>
      )}

      {/* 知识点网格 */}
      {view === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((kp, index) => (
            <motion.div
              key={kp.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">{kp.category}</span>
                  <h3 className="mt-2 font-semibold text-gray-900">{kp.name}</h3>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[kp.status].bg} ${statusColors[kp.status].text}`}>
                  {statusColors[kp.status].label}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">题目数量</span>
                  <span className="font-medium">{kp.questionCount} 道</span>
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-500">掌握度</span>
                    <span className="font-medium">{kp.mastery}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        kp.mastery >= 80 ? 'bg-green-500' :
                        kp.mastery >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${kp.mastery}%` }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <FiMap className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">没有找到匹配的知识点</p>
        </div>
      )}
    </div>
  )
}
