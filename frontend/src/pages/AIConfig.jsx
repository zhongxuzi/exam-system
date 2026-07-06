import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiPlus, FiEdit2, FiTrash2, FiCheckCircle, FiXCircle, FiStar, FiZap, FiEye, FiEyeOff, FiKey, FiCpu } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

const providerColors = {
  openai: 'from-emerald-500 to-teal-500',
  deepseek: 'from-blue-500 to-cyan-500',
  moonshot: 'from-purple-500 to-pink-500',
  zhipu: 'from-indigo-500 to-blue-500',
  qwen: 'from-orange-500 to-red-500',
  custom: 'from-gray-500 to-slate-500',
}

const providerLabels = {
  openai: 'OpenAI',
  deepseek: 'DeepSeek',
  moonshot: '月之暗面 Kimi',
  zhipu: '智谱 GLM',
  qwen: '通义千问',
  custom: '自定义',
}

export default function AIConfig() {
  const [configs, setConfigs] = useState([])
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [testing, setTesting] = useState(null)
  const [showKey, setShowKey] = useState({})
  const [formData, setFormData] = useState({
    provider: 'deepseek',
    name: '',
    api_key: '',
    api_base: '',
    model: '',
    temperature: '0.7',
    max_tokens: 2000,
    is_default: false,
  })

  const load = async () => {
    setLoading(true)
    try {
      const [c, p] = await Promise.all([
        api.get('/ai-config/'),
        api.get('/ai-config/providers')
      ])
      setConfigs(Array.isArray(c.data) ? c.data : [])
      setProviders(Array.isArray(p.data) ? p.data : [])
    } catch (e) {
      toast.error('加载失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const onProviderChange = (pid) => {
    const p = providers.find(x => x.id === pid)
    setFormData({
      ...formData,
      provider: pid,
      api_base: p?.api_base || '',
      model: p?.models?.[0] || '',
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editing) {
        const payload = { ...formData }
        if (!payload.api_key || payload.api_key.includes('***')) delete payload.api_key
        await api.put(`/ai-config/${editing.config_id}`, payload)
        toast.success('已更新')
      } else {
        await api.post('/ai-config/', formData)
        toast.success('已添加')
      }
      setShowModal(false)
      setEditing(null)
      setFormData({ provider: 'deepseek', name: '', api_key: '', api_base: '', model: '', temperature: '0.7', max_tokens: 2000, is_default: false })
      load()
    } catch (err) {
      toast.error(err.response?.data?.detail || '保存失败')
    }
  }

  const handleEdit = (c) => {
    setEditing(c)
    setFormData({
      provider: c.provider,
      name: c.name,
      api_key: c.api_key,
      api_base: c.api_base || '',
      model: c.model,
      temperature: c.temperature || '0.7',
      max_tokens: c.max_tokens || 2000,
      is_default: c.is_default,
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('确定删除此配置？')) return
    try {
      await api.delete(`/ai-config/${id}`)
      toast.success('已删除')
      load()
    } catch { toast.error('删除失败') }
  }

  const handleTest = async (c) => {
    setTesting(c.config_id)
    try {
      const res = await api.post(`/ai-config/${c.config_id}/test`)
      if (res.data.success) {
        toast.success(`连接成功：${res.data.reply?.slice(0, 30) || ''}`)
      } else {
        toast.error(`连接失败：${res.data.message}`)
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || '测试失败')
    } finally {
      setTesting(null)
    }
  }

  const handleSetDefault = async (c) => {
    try {
      await api.put(`/ai-config/${c.config_id}`, { is_default: true })
      toast.success('已设为默认')
      load()
    } catch { toast.error('操作失败') }
  }

  const currentProvider = providers.find(p => p.id === formData.provider)

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center shadow-lg">
              <FiCpu className="w-6 h-6 text-white" />
            </div>
            AI 配置
          </h1>
          <p className="text-sm text-gray-500 mt-2">配置你的 AI 服务，让 AI 功能真正为你所用</p>
        </div>
        <button
          onClick={() => { setEditing(null); setFormData({ provider: 'deepseek', name: '', api_key: '', api_base: 'https://api.deepseek.com/v1', model: 'deepseek-chat', temperature: '0.7', max_tokens: 2000, is_default: false }); setShowModal(true) }}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:-translate-y-0.5 transition-all"
        >
          <FiPlus className="w-5 h-5" /> 添加配置
        </button>
      </motion.div>

      {/* 说明卡片 */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-5 bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200/50">
        <div className="flex items-start gap-3">
          <FiZap className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-gray-700">
            <p className="font-semibold text-gray-900 mb-1">如何获取 API Key？</p>
            <ul className="space-y-1 text-gray-600">
              <li>• <b>DeepSeek</b>（推荐，便宜）：<a href="https://platform.deepseek.com/api_keys" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">platform.deepseek.com</a></li>
              <li>• <b>月之暗面 Kimi</b>：<a href="https://platform.moonshot.cn/console/api-keys" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">platform.moonshot.cn</a></li>
              <li>• <b>智谱 GLM</b>（有免费额度）：<a href="https://open.bigmodel.cn/usercenter/apikeys" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">open.bigmodel.cn</a></li>
              <li>• <b>通义千问</b>：<a href="https://dashscope.console.aliyun.com/apiKey" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">dashscope.console.aliyun.com</a></li>
              <li>• <b>OpenAI</b>：<a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">platform.openai.com</a></li>
            </ul>
          </div>
        </div>
      </motion.div>

      {/* 配置列表 */}
      {loading ? <LoadingSpinner /> : configs.length === 0 ? (
        <EmptyState title="尚未配置 AI 服务" description="点击右上角「添加配置」创建你的第一个 AI 配置" icon={FiCpu} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {configs.map((c, idx) => (
            <motion.div
              key={c.config_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-card p-5 relative overflow-hidden"
            >
              {c.is_default && (
                <div className="absolute top-3 right-3">
                  <span className="tag tag-warning flex items-center gap-1">
                    <FiStar className="w-3 h-3 fill-current" /> 默认
                  </span>
                </div>
              )}
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${providerColors[c.provider] || 'from-gray-400 to-gray-500'} flex items-center justify-center shadow-lg mb-3`}>
                <FiCpu className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">{c.name}</h3>
              <p className="text-sm text-gray-500 mt-0.5">{providerLabels[c.provider] || c.provider}</p>
              <div className="mt-3 space-y-1.5 text-xs text-gray-500">
                <div className="flex items-center gap-1.5">
                  <FiKey className="w-3.5 h-3.5" />
                  <span className="font-mono">{showKey[c.config_id] ? c.api_key : '••••••••••••'}</span>
                  <button onClick={() => setShowKey({ ...showKey, [c.config_id]: !showKey[c.config_id] })} className="ml-auto text-gray-400 hover:text-gray-600">
                    {showKey[c.config_id] ? <FiEyeOff className="w-3.5 h-3.5" /> : <FiEye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-gray-400">模型：</span>
                  <span className="font-mono font-medium text-gray-700">{c.model}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-100">
                <button
                  onClick={() => handleTest(c)}
                  disabled={testing === c.config_id}
                  className="flex-1 py-1.5 text-xs bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors font-medium disabled:opacity-50"
                >
                  {testing === c.config_id ? '测试中...' : '测试连接'}
                </button>
                {!c.is_default && (
                  <button onClick={() => handleSetDefault(c)} className="p-1.5 text-amber-500 hover:bg-amber-50 rounded-lg" title="设为默认">
                    <FiStar className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => handleEdit(c)} className="p-1.5 text-gray-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-lg">
                  <FiEdit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(c.config_id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 添加/编辑 Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          >
            <motion.form
              onSubmit={handleSubmit}
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-3xl">
                <h2 className="text-xl font-bold text-gray-900">{editing ? '编辑 AI 配置' : '添加 AI 配置'}</h2>
                <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                  <FiXCircle className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">服务商</label>
                  <div className="grid grid-cols-3 gap-2">
                    {providers.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onProviderChange(p.id)}
                        className={`p-2.5 rounded-xl border-2 text-sm font-medium transition-all ${
                          formData.provider === p.id
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                            : 'border-gray-200 text-gray-600 hover:border-gray-300'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">配置名称</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    placeholder="例如：我的 DeepSeek"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">API Key</label>
                  <input
                    type="password"
                    required={!editing}
                    value={formData.api_key}
                    onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-mono text-sm"
                    placeholder={editing ? '不修改请留空' : 'sk-...'}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    API Base URL {formData.provider !== 'custom' && <span className="text-gray-400">（可选）</span>}
                  </label>
                  <input
                    type="text"
                    required={formData.provider === 'custom'}
                    value={formData.api_base}
                    onChange={(e) => setFormData({ ...formData, api_base: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-mono text-sm"
                    placeholder="https://api.example.com/v1"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">模型名称</label>
                  {currentProvider?.models?.length > 0 ? (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {currentProvider.models.map(m => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setFormData({ ...formData, model: m })}
                          className={`px-3 py-1 text-xs rounded-lg border ${
                            formData.model === m
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                              : 'border-gray-200 text-gray-600 hover:border-gray-300'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <input
                    type="text"
                    required
                    value={formData.model}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 font-mono text-sm"
                    placeholder="deepseek-chat"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Temperature</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="2"
                      value={formData.temperature}
                      onChange={(e) => setFormData({ ...formData, temperature: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Max Tokens</label>
                    <input
                      type="number"
                      min="100"
                      max="8000"
                      value={formData.max_tokens}
                      onChange={(e) => setFormData({ ...formData, max_tokens: parseInt(e.target.value) })}
                      className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_default}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span className="text-sm text-gray-700">设为默认配置</span>
                </label>
              </div>

              <div className="p-6 border-t border-gray-100 flex gap-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50">
                  取消
                </button>
                <button type="submit" className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/30">
                  {editing ? '保存' : '添加'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
