import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiShare2, FiMessageSquare, FiUsers, FiPlus, FiLink } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function Social() {
  const [discussions, setDiscussions] = useState([])
  const [showNew, setShowNew] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', content: '', tags: '' })
  const [activeTab, setActiveTab] = useState('discussions')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (activeTab === 'discussions') {
      fetchDiscussions()
    }
  }, [activeTab])

  const fetchDiscussions = async () => {
    try {
      const res = await api.get('/social/discussions')
      setDiscussions(res.data || [])
    } catch (err) {
      console.error('Failed to fetch discussions:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePost = async () => {
    if (!newPost.title || !newPost.content) {
      toast.error('请填写标题和内容')
      return
    }
    try {
      const res = await api.post('/social/discussions', {
        title: newPost.title,
        content: newPost.content,
        tags: newPost.tags.split(',').map(t => t.trim()).filter(Boolean)
      })
      setDiscussions(prev => [res.data, ...prev])
      setNewPost({ title: '', content: '', tags: '' })
      setShowNew(false)
      toast.success('发布成功')
    } catch (err) {
      toast.error('发布失败')
    }
  }

  const handleShare = async (type) => {
    try {
      const targetId = Date.now().toString()
      const res = await api.post('/social/share', { type, target_id: targetId, message: '' })
      toast.success(res.data?.message || '分享链接已生成')
    } catch (err) {
      toast.error('分享失败')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习社区</h1>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors shadow-sm"
        >
          <FiPlus className="w-4 h-4" />
          发起讨论
        </button>
      </div>

      <div className="flex gap-4 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('discussions')}
          className={`pb-3 px-1 border-b-2 transition-colors ${
            activeTab === 'discussions' ? 'border-rose-500 text-rose-500 font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <FiMessageSquare className="w-4 h-4" />
            讨论区
          </div>
        </button>
        <button
          onClick={() => setActiveTab('shares')}
          className={`pb-3 px-1 border-b-2 transition-colors ${
            activeTab === 'shares' ? 'border-rose-500 text-rose-500 font-medium' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <FiShare2 className="w-4 h-4" />
            分享
          </div>
        </button>
      </div>

      {showNew && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">发起新讨论</h2>
          <div className="space-y-4">
            <input
              type="text" value={newPost.title}
              onChange={(e) => setNewPost(prev => ({ ...prev, title: e.target.value }))}
              placeholder="讨论标题"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
            />
            <textarea
              value={newPost.content}
              onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
              placeholder="分享你的想法..." rows={4}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none resize-none"
            />
            <input
              type="text" value={newPost.tags}
              onChange={(e) => setNewPost(prev => ({ ...prev, tags: e.target.value }))}
              placeholder="标签（用逗号分隔）"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
            />
            <div className="flex gap-3">
              <button onClick={() => setShowNew(false)} className="flex-1 py-3 border border-gray-200 rounded-2xl hover:bg-gray-50 transition-colors">取消</button>
              <button onClick={handleCreatePost} className="flex-1 py-3 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors">发布</button>
            </div>
          </div>
        </motion.div>
      )}

      {activeTab === 'discussions' && (
        loading ? (
          <div className="text-center py-12 text-gray-500">加载中...</div>
        ) : discussions.length === 0 ? (
          <div className="text-center py-16">
            <FiUsers className="w-14 h-14 text-rose-200 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">暂无讨论</p>
            <p className="text-gray-300 text-sm mt-1">快来发起第一个讨论吧</p>
          </div>
        ) : (
          <div className="space-y-4">
            {discussions.map((discussion, index) => (
              <motion.div
                key={discussion.discussion_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              >
                <h3 className="text-lg font-semibold text-gray-900">{discussion.title}</h3>
                <p className="mt-2 text-gray-600 line-clamp-2">{discussion.content}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {(discussion.tags || []).map((tag, i) => (
                    <span key={i} className="px-3 py-1 bg-rose-50 text-rose-500 rounded-full text-sm">{tag}</span>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="font-medium text-gray-700">{discussion.author_name}</span>
                    <span>{new Date(discussion.created_at).toLocaleDateString('zh-CN')}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                      <FiMessageSquare className="w-4 h-4" /> {discussion.reply_count || 0}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )
      )}

      {activeTab === 'shares' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { type: 'exam', title: '分享考试成绩', desc: '将你的考试成绩分享给同学' },
            { type: 'question', title: '分享题目', desc: '分享有趣的题目给朋友' },
            { type: 'wrong_questions', title: '分享错题本', desc: '与同学一起攻克错题' },
            { type: 'plan', title: '分享学习计划', desc: '互相监督，共同进步' },
          ].map((item, i) => (
            <motion.div
              key={item.type}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleShare(item.type)}
            >
              <div className="flex items-start gap-4">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
                </div>
                <FiLink className="w-5 h-5 text-rose-400" />
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
