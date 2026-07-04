import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiGitCommit, FiFile, FiClock, FiFilter, FiCode } from 'react-icons/fi'
import api from '../services/api'

const moduleColors = {
  question: 'bg-rose-50 text-rose-500',
  exam: 'bg-emerald-50 text-emerald-500',
  ai: 'bg-violet-50 text-violet-500',
  auth: 'bg-amber-50 text-amber-500',
  favorite: 'bg-pink-50 text-pink-500',
  plan: 'bg-sky-50 text-sky-500',
  comment: 'bg-teal-50 text-teal-500',
  analysis: 'bg-indigo-50 text-indigo-500',
  wrong_question: 'bg-orange-50 text-orange-500',
  social: 'bg-cyan-50 text-cyan-500',
}

const moduleNames = {
  question: '题库管理', exam: '考试管理', ai: 'AI功能', auth: '用户认证',
  favorite: '收藏功能', plan: '学习计划', comment: '教师批注',
  analysis: '数据分析', wrong_question: '错题本', social: '学习社区'
}

export default function DevLogs() {
  const [logs, setLogs] = useState([])
  const [moduleFilter, setModuleFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    try {
      const res = await api.get('/dev-logs', { params: { limit: 100 } })
      const data = res.data
      setLogs(Array.isArray(data) ? data : (data?.logs || []))
      setError(false)
    } catch (err) {
      setError(true)
      console.error('Failed to fetch dev logs:', err)
    } finally {
      setLoading(false)
    }
  }

  const modules = ['all', ...new Set(logs.map(l => l.module))]

  const filtered = moduleFilter === 'all' ? logs : logs.filter(l => l.module === moduleFilter)

  if (error) {
    return (
      <div className="text-center py-16">
        <FiCode className="w-14 h-14 text-rose-200 mx-auto mb-4" />
        <p className="text-gray-400 text-lg">需要开发者权限才能查看开发记录</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">开发记录</h1>
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <FiClock className="w-4 h-4" />
          <span>共 {logs.length} 条记录</span>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <FiFilter className="w-4 h-4 text-gray-400 flex-shrink-0" />
        {modules.map((m) => (
          <button
            key={m}
            onClick={() => setModuleFilter(m)}
            className={`px-4 py-2 rounded-2xl text-sm whitespace-nowrap transition-colors ${
              moduleFilter === m ? 'bg-rose-500 text-white shadow-sm' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'
            }`}
          >
            {m === 'all' ? '全部' : moduleNames[m] || m}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">加载中...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <FiCode className="w-14 h-14 text-rose-200 mx-auto mb-4" />
          <p className="text-gray-400 text-lg">暂无开发记录</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((log, index) => (
            <motion.div
              key={log.log_id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiGitCommit className="w-5 h-5 text-rose-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${moduleColors[log.module] || 'bg-gray-50 text-gray-500'}`}>
                      {moduleNames[log.module] || log.module}
                    </span>
                    {log.commit_id && (
                      <code className="text-xs bg-gray-50 px-2 py-1 rounded-lg font-mono text-gray-500">
                        {log.commit_id.slice(0, 8)}
                      </code>
                    )}
                    <span className="text-sm text-gray-400">{new Date(log.created_at).toLocaleString('zh-CN')}</span>
                  </div>
                  <p className="mt-2 text-gray-900 font-medium">{log.description}</p>
                  {log.files && log.files.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {log.files.map((file, i) => (
                        <span key={i} className="flex items-center gap-1 text-xs bg-gray-50 px-2 py-1 rounded-lg text-gray-500">
                          <FiFile className="w-3 h-3" />
                          <span className="truncate max-w-[200px]">{typeof file === 'string' ? file.split('/').pop() : file}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
