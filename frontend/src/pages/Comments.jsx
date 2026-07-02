import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiMessageCircle, FiUser, FiBook, FiCalendar, FiPlus, FiSearch } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockComments = [
  {
    id: 1,
    teacherName: '张老师',
    studentName: '李同学',
    examName: '数学期中考试',
    questionTitle: '第3题 - 导数计算',
    content: '解题思路很好，但需要注意求导后的化简步骤，建议多做相关练习。',
    createdAt: '2024-01-15 14:30',
    type: 'encouragement'
  },
  {
    id: 2,
    teacherName: '王老师',
    studentName: '李同学',
    examName: '英语单元测试',
    questionTitle: '阅读理解 - Passage B',
    content: '阅读速度需要提高，建议每天坚持阅读英文文章15分钟。注意关键词定位法的使用。',
    createdAt: '2024-01-14 10:20',
    type: 'suggestion'
  },
  {
    id: 3,
    teacherName: '张老师',
    studentName: '李同学',
    examName: '物理月考',
    questionTitle: '实验题 - 测量加速度',
    content: '实验数据处理有误，注意有效数字的保留规则。已标记需要复习的知识点。',
    createdAt: '2024-01-12 16:45',
    type: 'correction'
  }
]

const typeColors = {
  encouragement: 'bg-green-100 text-green-700',
  suggestion: 'bg-blue-100 text-blue-700',
  correction: 'bg-red-100 text-red-700'
}

const typeLabels = {
  encouragement: '鼓励',
  suggestion: '建议',
  correction: '纠正'
}

export default function Comments() {
  const [comments, setComments] = useState(mockComments)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  const filteredComments = comments.filter(c => {
    if (filter !== 'all' && c.type !== filter) return false
    if (searchTerm && !c.content.includes(searchTerm) && !c.examName.includes(searchTerm)) return false
    return true
  })

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">教师批注</h1>
      </div>

      {/* 搜索和筛选 */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜索批注内容..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'encouragement', 'suggestion', 'correction'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                filter === f
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {f === 'all' ? '全部' : typeLabels[f]}
            </button>
          ))}
        </div>
      </div>

      {/* 批注列表 */}
      <div className="space-y-4">
        {filteredComments.map((comment, index) => (
          <motion.div
            key={comment.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                  <FiUser className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">{comment.teacherName}</h3>
                  <p className="text-sm text-gray-500">给 {comment.studentName}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${typeColors[comment.type]}`}>
                {typeLabels[comment.type]}
              </span>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded-lg">
              <p className="text-gray-700">{comment.content}</p>
            </div>

            <div className="mt-4 flex items-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-1">
                <FiBook className="w-4 h-4" />
                <span>{comment.examName}</span>
              </div>
              <span>·</span>
              <span>{comment.questionTitle}</span>
              <span>·</span>
              <div className="flex items-center gap-1">
                <FiCalendar className="w-4 h-4" />
                <span>{comment.createdAt}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredComments.length === 0 && (
        <div className="text-center py-12">
          <FiMessageCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无批注</p>
        </div>
      )}
    </div>
  )
}
