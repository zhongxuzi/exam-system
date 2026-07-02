import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiShare2, FiMessageSquare, FiUsers, FiThumbsUp, FiSend, FiPlus, FiLink } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockDiscussions = [
  {
    id: 1,
    title: '如何提高数学解题速度？',
    content: '最近做题总是时间不够用，有没有好的方法提高解题速度？',
    author: '王小明',
    tags: ['数学', '学习方法'],
    replies: 12,
    likes: 25,
    createdAt: '2024-01-15'
  },
  {
    id: 2,
    title: '英语阅读理解技巧分享',
    content: '分享一下我总结的阅读理解做题技巧，希望对大家有帮助！',
    author: '李小红',
    tags: ['英语', '技巧分享'],
    replies: 8,
    likes: 42,
    createdAt: '2024-01-14'
  },
  {
    id: 3,
    title: '物理实验题常见错误汇总',
    content: '整理了物理实验题中常见的错误类型，大家注意避免。',
    author: '张老师',
    tags: ['物理', '教师指导'],
    replies: 15,
    likes: 38,
    createdAt: '2024-01-13'
  }
]

export default function Social() {
  const [discussions, setDiscussions] = useState(mockDiscussions)
  const [showNew, setShowNew] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', content: '', tags: '' })
  const [activeTab, setActiveTab] = useState('discussions')

  const handleCreatePost = () => {
    if (!newPost.title || !newPost.content) {
      toast.error('请填写标题和内容')
      return
    }
    const post = {
      id: Date.now(),
      title: newPost.title,
      content: newPost.content,
      author: '当前用户',
      tags: newPost.tags.split(',').map(t => t.trim()).filter(Boolean),
      replies: 0,
      likes: 0,
      createdAt: new Date().toISOString().split('T')[0]
    }
    setDiscussions(prev => [post, ...prev])
    setNewPost({ title: '', content: '', tags: '' })
    setShowNew(false)
    toast.success('发布成功')
  }

  const handleShare = (type) => {
    toast.success(`分享链接已复制到剪贴板`)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习社区</h1>
        <button
          onClick={() => setShowNew(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <FiPlus className="w-4 h-4" />
          发起讨论
        </button>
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
            <FiMessageSquare className="w-4 h-4" />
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

      {/* 发起新讨论 */}
      {showNew && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold mb-4">发起新讨论</h2>
          <div className="space-y-4">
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
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none resize-none"
            />
            <input
              type="text"
              value={newPost.tags}
              onChange={(e) => setNewPost(prev => ({ ...prev, tags: e.target.value }))}
              placeholder="标签（用逗号分隔）"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowNew(false)}
                className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                取消
              </button>
              <button
                onClick={handleCreatePost}
                className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                发布
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* 讨论列表 */}
      {activeTab === 'discussions' && (
        <div className="space-y-4">
          {discussions.map((discussion, index) => (
            <motion.div
              key={discussion.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
            >
              <h3 className="text-lg font-semibold text-gray-900">{discussion.title}</h3>
              <p className="mt-2 text-gray-600 line-clamp-2">{discussion.content}</p>
              
              <div className="mt-4 flex flex-wrap gap-2">
                {discussion.tags.map((tag, i) => (
                  <span key={i} className="px-3 py-1 bg-primary-50 text-primary-600 rounded-full text-sm">
                    {tag}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="font-medium text-gray-700">{discussion.author}</span>
                  <span>{discussion.createdAt}</span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <FiThumbsUp className="w-4 h-4" /> {discussion.likes}
                  </span>
                  <span className="flex items-center gap-1">
                    <FiMessageSquare className="w-4 h-4" /> {discussion.replies}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* 分享页面 */}
      {activeTab === 'shares' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { type: 'exam', title: '分享考试成绩', desc: '将你的考试成绩分享给同学', icon: '📊' },
            { type: 'question', title: '分享题目', desc: '分享有趣的题目给朋友', icon: '📝' },
            { type: 'wrong', title: '分享错题本', desc: '与同学一起攻克错题', icon: '❌' },
            { type: 'plan', title: '分享学习计划', desc: '互相监督，共同进步', icon: '📅' },
          ].map((item, i) => (
            <motion.div
              key={item.type}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleShare(item.type)}
            >
              <div className="flex items-start gap-4">
                <span className="text-3xl">{item.icon}</span>
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{item.title}</h3>
                  <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
                </div>
                <FiLink className="w-5 h-5 text-gray-400" />
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {discussions.length === 0 && activeTab === 'discussions' && (
        <div className="text-center py-12">
          <FiUsers className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无讨论</p>
        </div>
      )}
    </div>
  )
}
