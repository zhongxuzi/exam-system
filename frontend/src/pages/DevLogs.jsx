import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiGitCommit, FiFile, FiClock, FiFilter, FiCode } from 'react-icons/fi'

const mockLogs = [
  {
    id: 1,
    module: 'question',
    moduleName: '题库管理',
    commitId: 'a1b2c3d',
    files: ['backend/app/api/questions.py', 'frontend/src/pages/QuestionBank.jsx'],
    description: '完成题库CRUD功能，支持搜索、筛选和分页',
    author: '开发者',
    createdAt: '2024-01-15 10:30'
  },
  {
    id: 2,
    module: 'exam',
    moduleName: '考试管理',
    commitId: 'e4f5g6h',
    files: ['backend/app/api/exams.py', 'frontend/src/pages/ExamPage.jsx'],
    description: '实现考试创建、答题和自动评分功能',
    author: '开发者',
    createdAt: '2024-01-14 16:45'
  },
  {
    id: 3,
    module: 'ai',
    moduleName: 'AI功能',
    commitId: 'i7j8k9l',
    files: ['backend/app/api/ai.py', 'frontend/src/pages/AIAssistant.jsx'],
    description: '集成AI学习助手、智能出题和错题诊断功能',
    author: '开发者',
    createdAt: '2024-01-13 14:20'
  },
  {
    id: 4,
    module: 'auth',
    moduleName: '用户认证',
    commitId: 'm0n1o2p',
    files: ['backend/app/auth.py', 'backend/app/api/auth.py', 'frontend/src/stores/authStore.js'],
    description: '实现JWT认证、用户注册登录和个人资料管理',
    author: '开发者',
    createdAt: '2024-01-12 09:15'
  },
  {
    id: 5,
    module: 'favorite',
    moduleName: '收藏功能',
    commitId: 'q3r4s5t',
    files: ['backend/app/api/favorites.py', 'frontend/src/pages/Favorites.jsx'],
    description: '完成题目收藏和取消收藏功能',
    author: '开发者',
    createdAt: '2024-01-11 11:30'
  }
]

const moduleColors = {
  question: 'bg-blue-100 text-blue-700',
  exam: 'bg-green-100 text-green-700',
  ai: 'bg-purple-100 text-purple-700',
  auth: 'bg-orange-100 text-orange-700',
  favorite: 'bg-pink-100 text-pink-700',
  plan: 'bg-yellow-100 text-yellow-700',
  comment: 'bg-teal-100 text-teal-700',
  analysis: 'bg-indigo-100 text-indigo-700'
}

export default function DevLogs() {
  const [logs] = useState(mockLogs)
  const [moduleFilter, setModuleFilter] = useState('all')

  const modules = ['all', ...new Set(logs.map(l => l.module))]

  const filtered = moduleFilter === 'all' ? logs : logs.filter(l => l.module === moduleFilter)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">开发记录</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <FiClock className="w-4 h-4" />
          <span>共 {logs.length} 条记录</span>
        </div>
      </div>

      {/* 筛选 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <FiFilter className="w-4 h-4 text-gray-400 flex-shrink-0" />
        {modules.map((m) => (
          <button
            key={m}
            onClick={() => setModuleFilter(m)}
            className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
              moduleFilter === m
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
            }`}
          >
            {m === 'all' ? '全部' : mockLogs.find(l => l.module === m)?.moduleName || m}
          </button>
        ))}
      </div>

      {/* 日志列表 */}
      <div className="space-y-4">
        {filtered.map((log, index) => (
          <motion.div
            key={log.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white rounded-xl p-6 shadow-sm"
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                <FiGitCommit className="w-5 h-5 text-gray-600" />
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${moduleColors[log.module] || 'bg-gray-100 text-gray-700'}`}>
                    {log.moduleName}
                  </span>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono text-gray-600">
                    {log.commitId}
                  </code>
                  <span className="text-sm text-gray-500">{log.createdAt}</span>
                </div>

                <p className="mt-2 text-gray-900 font-medium">{log.description}</p>

                <div className="mt-3 flex flex-wrap gap-2">
                  {log.files.map((file, i) => (
                    <span key={i} className="flex items-center gap-1 text-xs bg-gray-50 px-2 py-1 rounded text-gray-600">
                      <FiFile className="w-3 h-3" />
                      <span className="truncate max-w-[200px]">{file.split('/').pop()}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <FiCode className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无开发记录</p>
        </div>
      )}
    </div>
  )
}
