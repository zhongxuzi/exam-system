import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiCode, FiClock, FiFilter, FiPlus, FiTrash, FiX,
  FiFile, FiUser
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

const moduleColors = {
  question: 'bg-blue-100 text-blue-700',
  exam: 'bg-green-100 text-green-700',
  ai: 'bg-purple-100 text-purple-700',
  auth: 'bg-orange-100 text-orange-700',
  favorite: 'bg-pink-100 text-pink-700',
  plan: 'bg-yellow-100 text-yellow-700',
  comment: 'bg-teal-100 text-teal-700',
  analysis: 'bg-indigo-100 text-indigo-700',
  social: 'bg-cyan-100 text-cyan-700',
  knowledge: 'bg-lime-100 text-lime-700'
}

const formatDate = (s) => {
  if (!s) return ''
  try {
    return new Date(s).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return s
  }
}

export default function DevLogs() {
  const { user } = useAuthStore()
  const canEdit = ['developer', 'admin', 'teacher'].includes(user?.role)

  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [moduleFilter, setModuleFilter] = useState('all')

  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    module: '',
    commit_id: '',
    files: '',
    description: ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [syncing, setSyncing] = useState(false)

  const handleSyncGit = async () => {
    setSyncing(true)
    try {
      const res = await api.post('/dev-logs/sync-git?limit=30')
      toast.success(res.data?.message || 'Git 提交同步成功')
      loadLogs()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Git 同步失败')
    } finally {
      setSyncing(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => loadLogs(), 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleFilter, keyword])

  const loadLogs = async () => {
    setLoading(true)
    try {
      const params = {}
      if (moduleFilter !== 'all') params.module = moduleFilter
      if (keyword.trim()) params.keyword = keyword.trim()
      const res = await api.get('/dev-logs/', { params })
      setLogs(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      // handled
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.module.trim() || !form.description.trim()) {
      toast.error('请填写模块和描述')
      return
    }
    setSubmitting(true)
    try {
      const files = form.files
        .split(/[\n,，]/)
        .map(f => f.trim())
        .filter(Boolean)
      await api.post('/dev-logs/', {
        module: form.module.trim(),
        commit_id: form.commit_id.trim() || undefined,
        files,
        description: form.description.trim()
      })
      toast.success('已添加')
      setShowForm(false)
      setForm({ module: '', commit_id: '', files: '', description: '' })
      loadLogs()
    } catch (e) {
      // 拦截器已处理
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('确定要删除这条日志吗？')) return
    try {
      await api.delete(`/dev-logs/${id}`)
      toast.success('已删除')
      setLogs(prev => prev.filter(l => l.log_id !== id))
    } catch (e) {
      // 拦截器已处理
    }
  }

  const modules = ['all', ...Array.from(new Set(logs.map(l => l.module).filter(Boolean)))]

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">开发记录</h1>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <FiClock className="w-4 h-4" />
            <span>共 {logs.length} 条记录</span>
          </div>
          {canEdit && (
            <>
              <button
                onClick={handleSyncGit}
                disabled={syncing}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-lg hover:from-purple-600 hover:to-indigo-700 transition-colors disabled:opacity-60"
              >
                <svg className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {syncing ? '同步中...' : '同步 Git 提交'}
              </button>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <FiPlus className="w-4 h-4" />
                新增记录
              </button>
            </>
          )}
        </div>
      </div>

      {/* 筛选 */}
      <div className="flex flex-col gap-3">
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索关键词（描述/提交ID/文件名）..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
          />
        </div>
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
              {m === 'all' ? '全部' : m}
            </button>
          ))}
        </div>
      </div>

      {/* 列表 */}
      {loading ? (
        <LoadingSpinner />
      ) : logs.length === 0 ? (
        <EmptyState title="暂无开发记录" description="开发日志会显示在这里" />
      ) : (
        <div className="space-y-4">
          {logs.map((log, index) => (
            <motion.div
              key={log.log_id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl p-6 shadow-sm"
            >
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiCode className="w-5 h-5 text-gray-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${moduleColors[log.module] || 'bg-gray-100 text-gray-700'}`}>
                      {log.module}
                    </span>
                    {log.commit_id && (
                      <code className="text-xs bg-gray-100 px-2 py-1 rounded font-mono text-gray-600">
                        {log.commit_id}
                      </code>
                    )}
                    {log.author && (
                      <span className="text-sm text-gray-500 flex items-center gap-1">
                        <FiUser className="w-3 h-3" /> {log.author}
                      </span>
                    )}
                    <span className="text-sm text-gray-500 ml-auto">
                      {formatDate(log.created_at)}
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => handleDelete(log.log_id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                        title="删除"
                      >
                        <FiTrash className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <p className="mt-2 text-gray-900 font-medium whitespace-pre-wrap">{log.description}</p>

                  {Array.isArray(log.files) && log.files.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {log.files.map((file, i) => (
                        <span key={i} className="flex items-center gap-1 text-xs bg-gray-50 px-2 py-1 rounded text-gray-600">
                          <FiFile className="w-3 h-3" />
                          <span className="truncate max-w-[240px]">{file}</span>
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

      {/* 新增记录弹窗 */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl shadow-lg max-w-lg w-full"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold">新增开发记录</h3>
                <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600">
                  <FiX className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">模块 *</label>
                  <input
                    type="text"
                    value={form.module}
                    onChange={(e) => setForm(prev => ({ ...prev, module: e.target.value }))}
                    placeholder="如 question / exam / auth"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">Commit ID</label>
                  <input
                    type="text"
                    value={form.commit_id}
                    onChange={(e) => setForm(prev => ({ ...prev, commit_id: e.target.value }))}
                    placeholder="可选"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">相关文件（每行一个 / 逗号分隔）</label>
                  <textarea
                    value={form.files}
                    onChange={(e) => setForm(prev => ({ ...prev, files: e.target.value }))}
                    rows={3}
                    placeholder="frontend/src/pages/Xxx.jsx"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">描述 *</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={4}
                    placeholder="本次改动说明..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                    required
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                  >
                    {submitting ? '提交中...' : '提交'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
