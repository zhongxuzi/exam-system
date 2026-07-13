import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FiShare2, FiMessageCircle, FiUsers, FiHeart, FiPlus, FiCopy, FiSearch,
  FiTrash, FiX, FiHash, FiTrendingUp, FiClock, FiSend, FiEdit3, FiAward
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { ws } from '../services/websocket'

const formatDate = (s) => {
  if (!s) return ''
  try {
    const d = new Date(s)
    const now = new Date()
    const diff = (now - d) / 1000
    if (diff < 60) return '刚刚'
    if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`
    if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`
    if (diff < 604800) return `${Math.floor(diff / 86400)}天前`
    return d.toLocaleDateString('zh-CN')
  } catch { return s }
}

// 颜色主题（根据用户名首字符生成）
const AVATAR_COLORS = [
  'from-red-500 to-pink-500',
  'from-orange-500 to-amber-500',
  'from-yellow-500 to-lime-500',
  'from-green-500 to-emerald-500',
  'from-teal-500 to-cyan-500',
  'from-blue-500 to-indigo-500',
  'from-purple-500 to-pink-500',
  'from-fuchsia-500 to-rose-500',
]

const getAvatarColor = (name) => {
  if (!name) return AVATAR_COLORS[0]
  const idx = name.charCodeAt(0) % AVATAR_COLORS.length
  return AVATAR_COLORS[idx]
}

const HOT_TAGS = ['学习方法', '刷题技巧', '错题分析', '经验分享', '答疑', '资源']

export default function Social() {
  const { user } = useAuthStore()

  const [discussions, setDiscussions] = useState([])
  const [loading, setLoading] = useState(true)
  const [keyword, setKeyword] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [sortBy, setSortBy] = useState('latest') // latest / hot

  const [showNew, setShowNew] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', content: '', tags: '' })
  const [submitting, setSubmitting] = useState(false)

  const [expandedId, setExpandedId] = useState(null)
  const [replyContent, setReplyContent] = useState('')
  const [repliesMap, setRepliesMap] = useState({})
  const [replyLoading, setReplyLoading] = useState(false)

  useEffect(() => { loadDiscussions() }, [tagFilter, keyword])

  // WebSocket 实时监听新回复和新帖子
  useEffect(() => {
    const refreshReplies = async (postId) => {
      try {
        const res = await api.get(`/social/discussions/${postId}/replies`)
        setRepliesMap(prev => ({ ...prev, [postId]: Array.isArray(res.data) ? res.data : [] }))
      } catch { }
    }
    const unsubNewReply = ws.on('new_reply', (msg) => {
      toast.success(`${msg.data?.author_name || '有人'} 回复了你的帖子`, { icon: '💬' })
      if (expandedId === msg.data?.post_id) refreshReplies(msg.data.post_id)
    })
    const unsubReplyCreated = ws.on('reply_created', (msg) => {
      if (expandedId === msg.data?.post_id) refreshReplies(msg.data.post_id)
    })
    const unsubPostCreated = ws.on('post_created', () => {
      loadDiscussions()
    })
    return () => {
      unsubNewReply()
      unsubReplyCreated()
      unsubPostCreated()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedId])

  const loadDiscussions = async () => {
    setLoading(true)
    try {
      const params = {}
      if (tagFilter) params.tag = tagFilter
      if (keyword) params.keyword = keyword
      const res = await api.get('/social/discussions', { params })
      let list = Array.isArray(res.data) ? res.data : []
      if (sortBy === 'hot') {
        list = [...list].sort((a, b) => (b.likes || 0) + (b.replies || 0) - (a.likes || 0) - (a.replies || 0))
      }
      setDiscussions(list)
    } catch { } finally { setLoading(false) }
  }

  useEffect(() => {
    if (sortBy === 'hot') {
      setDiscussions(prev => [...prev].sort((a, b) => (b.likes || 0) + (b.replies || 0) - (a.likes || 0) - (a.replies || 0)))
    } else {
      loadDiscussions()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortBy])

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
      toast.success('发布成功 🎉')
      setNewPost({ title: '', content: '', tags: '' })
      setShowNew(false)
      loadDiscussions()
    } catch { } finally { setSubmitting(false) }
  }

  const handleLike = async (id) => {
    try {
      await api.post(`/social/discussions/${id}/like`)
      setDiscussions(prev => prev.map(d =>
        d.discussion_id === id ? { ...d, likes: (d.likes || 0) + 1, _liked: true } : d
      ))
    } catch { }
  }

  const toggleExpand = async (id) => {
    if (expandedId === id) {
      setExpandedId(null)
      return
    }
    setExpandedId(id)
    if (!repliesMap[id]) {
      try {
        const res = await api.get(`/social/discussions/${id}/replies`)
        setRepliesMap(prev => ({ ...prev, [id]: Array.isArray(res.data) ? res.data : [] }))
      } catch { }
    }
  }

  const submitReply = async (id) => {
    if (!replyContent.trim()) { toast.error('请输入回复内容'); return }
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
    } catch { } finally { setReplyLoading(false) }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('确定要删除这条讨论吗？')) return
    try {
      await api.delete(`/social/discussions/${id}`)
      toast.success('已删除')
      setDiscussions(prev => prev.filter(d => d.discussion_id !== id))
    } catch { }
  }

  const currentUserId = user?.user_id || user?.id

  // 统计
  const totalDiscussions = discussions.length
  const totalReplies = discussions.reduce((s, d) => s + (d.replies || 0), 0)
  const totalLikes = discussions.reduce((s, d) => s + (d.likes || 0), 0)

  return (
    <div className="space-y-6">
      {/* 页头 */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-500 p-8 text-white"
      >
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-16 -right-16 w-64 h-64 bg-white rounded-full blur-3xl" />
          <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-3">
              <FiUsers className="w-8 h-8" /> 学习社区
            </h1>
            <p className="text-indigo-100 mt-2">和同学交流学习心得、共同成长</p>
            <div className="flex gap-6 mt-4 text-sm">
              <div>
                <span className="text-2xl font-bold">{totalDiscussions}</span>
                <span className="text-indigo-200 ml-1">讨论</span>
              </div>
              <div>
                <span className="text-2xl font-bold">{totalReplies}</span>
                <span className="text-indigo-200 ml-1">回复</span>
              </div>
              <div>
                <span className="text-2xl font-bold">{totalLikes}</span>
                <span className="text-indigo-200 ml-1">点赞</span>
              </div>
            </div>
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="px-6 py-3 bg-white/20 backdrop-blur-sm rounded-2xl font-semibold hover:bg-white/30 transition-all flex items-center gap-2 shadow-xl"
          >
            <FiEdit3 className="w-5 h-5" /> 发起讨论
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 主内容区 */}
        <div className="lg:col-span-3 space-y-4">
          {/* 搜索和排序 */}
          <div className="glass-card p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜索讨论标题或内容..."
                className="w-full pl-10 pr-4 py-2.5 bg-white/50 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setSortBy('latest')}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
                  sortBy === 'latest' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/30' : 'bg-white/50 text-gray-600 hover:bg-white'
                }`}
              >
                <FiClock className="w-4 h-4" /> 最新
              </button>
              <button
                onClick={() => setSortBy('hot')}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 transition-all ${
                  sortBy === 'hot' ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/30' : 'bg-white/50 text-gray-600 hover:bg-white'
                }`}
              >
                <FiTrendingUp className="w-4 h-4" /> 热门
              </button>
            </div>
          </div>

          {/* 讨论列表 */}
          {loading ? <LoadingSpinner /> : discussions.length === 0 ? (
            <EmptyState title="暂无讨论" description="快来发起第一个讨论吧！" icon={FiMessageCircle} />
          ) : (
            <div className="space-y-4">
              {discussions.map((d, index) => {
                const canDelete = currentUserId && (d.user_id === currentUserId || user?.role === 'admin')
                const authorName = d.author || `用户${(d.user_id || '').slice(0, 4)}`
                const expanded = expandedId === d.discussion_id
                return (
                  <motion.div
                    key={d.discussion_id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    className="glass-card overflow-hidden"
                  >
                    <div className="p-5">
                      {/* 作者信息 */}
                      <div className="flex items-start gap-3">
                        <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${getAvatarColor(authorName)} flex items-center justify-center text-white font-bold shadow-lg flex-shrink-0`}>
                          {authorName.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-gray-900">{authorName}</span>
                            {d.user_id === currentUserId && (
                              <span className="tag tag-primary text-[10px]">我</span>
                            )}
                            <span className="text-xs text-gray-400">·</span>
                            <span className="text-xs text-gray-400">{formatDate(d.created_at)}</span>
                          </div>
                          <h3 className="text-lg font-bold text-gray-900 mt-1 leading-snug">{d.title}</h3>
                        </div>
                        {canDelete && (
                          <button
                            onClick={() => handleDelete(d.discussion_id)}
                            className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="删除"
                          >
                            <FiTrash className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* 内容 */}
                      <p className="mt-3 text-gray-600 whitespace-pre-wrap leading-relaxed line-clamp-4">{d.content}</p>

                      {/* 标签 */}
                      {Array.isArray(d.tags) && d.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {d.tags.map((tag, i) => (
                            <button
                              key={i}
                              onClick={() => setTagFilter(tag)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-600 rounded-full text-xs font-medium hover:bg-indigo-100 transition-colors"
                            >
                              <FiHash className="w-3 h-3" />{tag}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* 操作栏 */}
                      <div className="mt-4 pt-4 border-t border-gray-100 flex items-center gap-4">
                        <button
                          onClick={() => handleLike(d.discussion_id)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all ${
                            d._liked ? 'bg-pink-50 text-pink-500' : 'text-gray-500 hover:bg-pink-50 hover:text-pink-500'
                          }`}
                        >
                          <FiHeart className={`w-4 h-4 ${d._liked ? 'fill-current' : ''}`} />
                          {d.likes || 0}
                        </button>
                        <button
                          onClick={() => toggleExpand(d.discussion_id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-gray-500 hover:bg-indigo-50 hover:text-indigo-500 transition-all"
                        >
                          <FiMessageCircle className="w-4 h-4" />
                          {d.replies || 0}
                        </button>
                      </div>
                    </div>

                    {/* 展开的回复区 */}
                    <AnimatePresence>
                      {expanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="bg-gradient-to-b from-gray-50/80 to-white border-t border-gray-100 overflow-hidden"
                        >
                          <div className="p-5 space-y-3">
                            {(repliesMap[d.discussion_id] || []).length > 0 ? (
                              (repliesMap[d.discussion_id] || []).map((r, ri) => {
                                const rName = r.author || `用户${(r.user_id || '').slice(0, 4)}`
                                return (
                                  <motion.div
                                    key={r.reply_id || ri}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: ri * 0.05 }}
                                    className="flex gap-3"
                                  >
                                    <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${getAvatarColor(rName)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                                      {rName.charAt(0)}
                                    </div>
                                    <div className="flex-1 bg-white rounded-2xl p-3 shadow-sm">
                                      <div className="flex items-center gap-2 mb-1">
                                        <span className="text-sm font-semibold text-gray-800">{rName}</span>
                                        <span className="text-xs text-gray-400">{formatDate(r.created_at)}</span>
                                      </div>
                                      <p className="text-sm text-gray-600 whitespace-pre-wrap">{r.content}</p>
                                    </div>
                                  </motion.div>
                                )
                              })
                            ) : (
                              <p className="text-sm text-gray-400 text-center py-3">还没有回复，来做第一个回复的人吧 ✨</p>
                            )}
                            {/* 回复输入框 */}
                            <div className="flex gap-2 pt-2">
                              <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${getAvatarColor(user?.name || 'U')} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                                {(user?.name || 'U').charAt(0)}
                              </div>
                              <input
                                type="text"
                                value={replyContent}
                                onChange={(e) => setReplyContent(e.target.value)}
                                placeholder="友善发言，理性讨论..."
                                className="flex-1 px-4 py-2 bg-white border border-gray-200 rounded-full focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-sm"
                                onKeyDown={(e) => { if (e.key === 'Enter') submitReply(d.discussion_id) }}
                              />
                              <button
                                onClick={() => submitReply(d.discussion_id)}
                                disabled={replyLoading}
                                className="p-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-full disabled:opacity-50 shadow-lg shadow-indigo-500/30 hover:scale-105 transition-transform"
                              >
                                <FiSend className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>

        {/* 侧边栏 */}
        <div className="space-y-4">
          {/* 热门标签 */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-5">
            <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-3">
              <FiHash className="w-4 h-4 text-indigo-500" /> 热门标签
            </h3>
            <div className="flex flex-wrap gap-2">
              {HOT_TAGS.map(tag => (
                <button
                  key={tag}
                  onClick={() => setTagFilter(tagFilter === tag ? '' : tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    tagFilter === tag
                      ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white shadow-md'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
            {tagFilter && (
              <button
                onClick={() => setTagFilter('')}
                className="mt-3 text-xs text-gray-400 hover:text-gray-600"
              >
                清除筛选 ×
              </button>
            )}
          </motion.div>

          {/* 社区规范 */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
            className="glass-card p-5 bg-gradient-to-br from-amber-50 to-orange-50 border-amber-200/50"
          >
            <h3 className="font-bold text-gray-900 flex items-center gap-2 mb-3">
              <FiAward className="w-4 h-4 text-amber-500" /> 社区公约
            </h3>
            <ul className="text-xs text-gray-600 space-y-2">
              <li className="flex gap-2">
                <span className="text-amber-500">•</span>
                <span>友善交流，尊重他人</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-500">•</span>
                <span>分享真实学习经验</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-500">•</span>
                <span>不发布广告和无关内容</span>
              </li>
              <li className="flex gap-2">
                <span className="text-amber-500">•</span>
                <span>积极互动，共同成长</span>
              </li>
            </ul>
          </motion.div>
        </div>
      </div>

      {/* 新建讨论弹窗 */}
      <AnimatePresence>
        {showNew && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowNew(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full overflow-hidden"
            >
              <div className="p-6 bg-gradient-to-r from-indigo-600 to-purple-600 text-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <FiEdit3 className="w-5 h-5" /> 发起新讨论
                    </h3>
                    <p className="text-indigo-100 text-sm mt-1">分享你的学习心得吧</p>
                  </div>
                  <button onClick={() => setShowNew(false)} className="text-white/70 hover:text-white p-2 rounded-lg hover:bg-white/10">
                    <FiX className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">标题</label>
                  <input
                    type="text"
                    value={newPost.title}
                    onChange={(e) => setNewPost(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="一个吸引人的标题..."
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    maxLength={100}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">内容</label>
                  <textarea
                    value={newPost.content}
                    onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="详细说说你的想法或问题..."
                    rows={6}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">标签（用逗号分隔）</label>
                  <input
                    type="text"
                    value={newPost.tags}
                    onChange={(e) => setNewPost(prev => ({ ...prev, tags: e.target.value }))}
                    placeholder="例如：数学, 学习方法, 求助"
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {HOT_TAGS.map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          const cur = newPost.tags.split(/[,，]/).map(t => t.trim()).filter(Boolean)
                          if (!cur.includes(tag)) {
                            setNewPost({ ...newPost, tags: [...cur, tag].join(', ') })
                          }
                        }}
                        className="px-2 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full hover:bg-indigo-100 hover:text-indigo-600 transition-colors"
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowNew(false)}
                    className="flex-1 py-2.5 border border-gray-200 rounded-xl font-medium text-gray-700 hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleCreatePost}
                    disabled={submitting}
                    className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {submitting ? '发布中...' : <><FiSend className="w-4 h-4" /> 发布</>}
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
