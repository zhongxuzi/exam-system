import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiShare2, FiMessageCircle, FiUsers, FiThumbsUp, FiHeart,
  FiPlus, FiCopy, FiSearch, FiTrash, FiX
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'

const formatDate = (s) => {
  if (!s) return ''
  try {
    return new Date(s).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return s
  }
}

const SHARE_ITEMS = [
  { type: 'exam', title: '分享考试成绩', desc: '将你的考试成绩分享给同学', icon: '📊' },
  { type: 'question', title: '分享题目', desc: '分享有趣的题目给朋友', icon: '📝' },
  { type: 'wrong', title: '分享错题本', desc: '与同学一起攻克错题', icon: '❌' },
  { type: 'plan', title: '分享学习计划', desc: '互相监督，共同进步', icon: '📅' }
]

export default function Social() {
  const { user } = useAuthStore()

  const [discussions, setDiscussions] = useState([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [activeTab, setActiveTab] = useState('discussions')

  const [showNew, setShowNew] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', content: '', tags: '' })
  const [submitting, setSubmitting] = useState(false)

  const [shareModal, setShareModal] = useState(null) // { type }
  const [targetId, setTargetId] = useState('')
  const [sharing, setSharing] = useState(false)

  const [replyTo, setReplyTo] = useState(null)
  const [replyContent, setReplyContent] = useState('')
  const [repliesMap, setRepliesMap] = useState({})
  const [replyLoading, setReplyLoading] = useState(false)

  useEffect(() => {
    if (activeTab === 'discussions') {
      loadDiscussions()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, tagFilter, keyword])

  const loadDiscussions = async () => {
    setLoading(true)
    try {
      const params = {}
      if (tagFilter) params.tag = tagFilter
      if (keyword) params.keyword = keyword
      const res = await api.get('/social/discussions', { params })
      setDiscussions(Array.isArray(res.data) ? res.data : [])
    } catch (e) {
      // handled
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePost = async () => {
    if (!newPost.title.trim() || !newPost.content.trim()) {
      toast.error('请填写标题和内容')
      return
    }
    setSubmitting(true)
    try {
      const tags = newPost.tags.split(/[,，]/).map(t => t.trim()).filter(Boolean)
      await api.post('/social/discussions', {
        title: newPost.title.trim(),
        content: newPost.content.trim(),
        tags
      })
      toast.success('发布成功')
      setNewPost({ title: '', content: '', tags: '' })
      setShowNew(false)
      loadDiscussions()
    } catch (e) {
      // 拦截器已处理
    } finally {
      setSubmitting(false)
    }
  }

  const handleLike = async (id) => {
    try {
      await api.post(`/social/discussions/${id}/like`)
      setDiscussions(prev => prev.map(d =>
        d.discussion_id === id ? { ...d, likes: (d.likes || 0) + 1 } : d
      ))
    } catch (e) {
      // 拦截器已处理
    }
  }

  const loadReplies = async (id) => {
    if (repliesMap[id]) {
      setReplyTo(replyTo === id ? null : id)
      return
    }
    try {
      const res = await api.get(`/social/discussions/${id}/replies`)
      setRepliesMap(prev => ({ ...prev, [id]: Array.isArray(res.data) ? res.data : [] }))
      setReplyTo(id)
    } catch (e) {}
  }

  const submitReply = async (id) => {
    if (!replyContent.trim()) {
      toast.error('请输入回复内容')
      return
    }
    setReplyLoading(true)
    try {
      await api.post(`/social/discussions/${id}/replies`, { content: replyContent.trim() })
      toast.success('回复成功')
      setReplyContent('')
      const res = await api.get(`/social/discussions/${id}/replies`)
      setRepliesMap(prev => ({ ...prev, [id]: Array.isArray(res.data) ? res.data : [] }))
      setDiscussions(prev => prev.map(d =>
        d.discussion_id === id ? { ...d, replies: (d.replies || 0) + 1 } : d
      ))
    } catch (e) {} finally { setReplyLoading(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('确定要删除这条讨论吗？')) return
    try {
      await api.delete(`/social/discussions/${id}`)
      toast.success('已删除')
      setDiscussions(prev => prev.filter(d => d.discussion_id !== id))
    } catch (e) {
      // 拦截器已处理
    }
  }

  const openShareModal = (type) => {
    setShareModal({ type })
    setTargetId('')
  }

  const handleShare = async () => {
    if (!shareModal) return
    if (!targetId) {
      toast.error('请填写要分享的目标 ID')
      return
    }
    setSharing(true)
    try {
      const res = await api.post('/social/share', {
        type: shareModal.type,
        target_id: Number(targetId) || targetId
      })
      const shareLink = res.data?.share_link
      if (shareLink) {
        try {
          await navigator.clipboard.writeText(shareLink)
          toast.success('分享链接已复制到剪贴板')
        } catch {
          toast.success('分享成功：' + shareLink)
        }
      } else {
        toast.success('分享成功')
      }
      setShareModal(null)
      setTargetId('')
    } catch (e) {
      // 拦截器已处理
    } finally {
      setSharing(false)
    }
  }

  const currentUserId = user?.user_id || user?.id

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">学习社区</h1>
        {activeTab === 'discussions' && (
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <FiPlus className="w-4 h-4" />
            发起讨论
          </button>
        )}
      </div>

      {/* 标签页 */}
      <div className="flex gap-4 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('discussions')}
          className={`pb-3 px-1 border-b-2 transition-colors ${
            activeTab === 'discussions'
              ? 'border-primary-600 text-primary-600 font-medium'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <FiMessageCircle className="w-4 h-4" />
            讨论区
          </div>
        </button>
        <button
          onClick={() => setActiveTab('shares')}
          className={`pb-3 px-1 border-b-2 transition-colors ${
            activeTab === 'shares'
              ? 'border-primary-600 text-primary-600 font-medium'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <FiShare2 className="w-4 h-4" />
            分享
          </div>
        </button>
      </div>

      {/* 讨论列表 */}
      {activeTab === 'discussions' && (
        <>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索讨论..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <input
              type="text"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="按标签筛选..."
              className="sm:w-48 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          {loading ? (
            <div className="text-center text-gray-500 py-12">加载中...</div>
          ) : discussions.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl shadow-sm">
              <FiUsers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">暂无讨论</p>
            </div>
          ) : (
            <div className="space-y-4">
              {discussions.map((d, index) => {
                const canDelete = currentUserId && (d.user_id === currentUserId || user?.role === 'admin')
                return (
                  <motion.div
                    key={d.discussion_id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-semibold text-gray-900">{d.title}</h3>
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(d.discussion_id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg flex-shrink-0"
                          title="删除"
                        >
                          <FiTrash className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <p className="mt-2 text-gray-600 line-clamp-3 whitespace-pre-wrap">{d.content}</p>

                    {Array.isArray(d.tags) && d.tags.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {d.tags.map((tag, i) => (
                          <span key={i} className="px-3 py-1 bg-primary-50 text-primary-600 rounded-full text-sm">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-3 text-sm text-gray-500">
                        <span className="font-medium text-gray-700">{d.author || `用户#${d.user_id}`}</span>
                        <span>{formatDate(d.created_at)}</span>
                      </div>
                      <div className="flex items-center gap-3 text-sm text-gray-500">
                        <button
                          onClick={() => handleLike(d.discussion_id)}
                          className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                        >
                          <FiHeart className="w-4 h-4" /> {d.likes || 0}
                        </button>
                        <button
                          onClick={() => loadReplies(d.discussion_id)}
                          className="flex items-center gap-1 hover:text-primary-600 transition-colors"
                        >
                          <FiMessageCircle className="w-4 h-4" /> {d.replies || 0}
                        </button>
                      </div>
                    </div>

                    {replyTo === d.discussion_id && (
                      <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                        {(repliesMap[d.discussion_id] || []).length > 0 ? (
                          <div className="space-y-2">
                            {repliesMap[d.discussion_id].map((r, ri) => (
                              <div key={r.reply_id || ri} className="flex gap-3 text-sm">
                                <div className="w-7 h-7 bg-gray-100 rounded-full flex items-center justify-center text-xs text-gray-500 flex-shrink-0">
                                  {(r.author || 'U').charAt(0)}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="font-medium text-gray-700">{r.author || `用户#${r.user_id}`}</span>
                                    <span className="text-gray-400 text-xs">{formatDate(r.created_at)}</span>
                                  </div>
                                  <p className="text-gray-600 mt-1 whitespace-pre-wrap">{r.content}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-400">暂无回复</p>
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyContent}
                            onChange={(e) => setReplyContent(e.target.value)}
                            placeholder="写下你的回复..."
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                            onKeyDown={(e) => { if (e.key === 'Enter') submitReply(d.discussion_id) }}
                          />
                          <button
                            onClick={() => submitReply(d.discussion_id)}
                            disabled={replyLoading}
                            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm disabled:opacity-50"
                          >
                            {replyLoading ? '发送中...' : '回复'}
                          </button>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* 分享页面 */}
      {activeTab === 'shares' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SHARE_ITEMS.map((item, i) => (
            <motion.div
              key={item.type}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              onClick={() => openShareModal(item.type)}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start gap-4">
                <span className="text-3xl">{item.icon}</span>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
                </div>
                <FiShare2 className="w-5 h-5 text-gray-400" />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 新建讨论弹窗 */}
      <AnimatePresence>
        {showNew && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setShowNew(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl shadow-lg max-w-lg w-full"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold">发起新讨论</h3>
                <button onClick={() => setShowNew(false)} className="text-gray-400 hover:text-gray-600">
                  <FiX className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <input
                  type="text"
                  value={newPost.title}
                  onChange={(e) => setNewPost(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="讨论标题"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                />
                <textarea
                  value={newPost.content}
                  onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                  placeholder="分享你的想法..."
                  rows={5}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                />
                <input
                  type="text"
                  value={newPost.tags}
                  onChange={(e) => setNewPost(prev => ({ ...prev, tags: e.target.value }))}
                  placeholder="标签（用逗号分隔）"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                />
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowNew(false)}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleCreatePost}
                    disabled={submitting}
                    className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                  >
                    {submitting ? '发布中...' : '发布'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 分享弹窗 */}
      <AnimatePresence>
        {shareModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
            onClick={() => setShareModal(null)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl shadow-lg max-w-md w-full"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <FiShare2 className="w-5 h-5 text-primary-600" /> 生成分享链接
                </h3>
                <button onClick={() => setShareModal(null)} className="text-gray-400 hover:text-gray-600">
                  <FiX className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-sm text-gray-600">
                  类型：<span className="font-medium">{SHARE_ITEMS.find(s => s.type === shareModal.type)?.title}</span>
                </p>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">目标 ID</label>
                  <input
                    type="text"
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    placeholder="输入要分享的内容 ID"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShareModal(null)}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleShare}
                    disabled={sharing}
                    className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <FiCopy className="w-4 h-4" />
                    {sharing ? '生成中...' : '生成并复制'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
