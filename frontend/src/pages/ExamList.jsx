import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiClock, FiFileText, FiUsers, FiPlay } from 'react-icons/fi'

const mockExams = [
  {
    id: 1,
    title: '数学期中考试',
    description: '涵盖函数、导数、积分等知识点',
    duration: 120,
    totalScore: 100,
    questionCount: 30,
    status: 'available',
    startTime: '2024-01-20 09:00',
    endTime: '2024-01-20 11:00'
  },
  {
    id: 2,
    title: '英语单元测试',
    description: 'Unit 3 词汇和语法',
    duration: 60,
    totalScore: 50,
    questionCount: 20,
    status: 'available',
    startTime: '2024-01-22 14:00',
    endTime: '2024-01-22 15:00'
  },
  {
    id: 3,
    title: '物理月考',
    description: '力学和电磁学综合测试',
    duration: 90,
    totalScore: 100,
    questionCount: 25,
    status: 'completed',
    score: 78,
    startTime: '2024-01-10 09:00',
    endTime: '2024-01-10 10:30'
  },
  {
    id: 4,
    title: '化学练习',
    description: '有机化学基础',
    duration: 45,
    totalScore: 50,
    questionCount: 15,
    status: 'upcoming',
    startTime: '2024-01-25 10:00',
    endTime: '2024-01-25 10:45'
  },
]

const statusMap = {
  available: { label: '可参加', color: 'bg-green-100 text-green-700' },
  upcoming: { label: '未开始', color: 'bg-blue-100 text-blue-700' },
  completed: { label: '已完成', color: 'bg-gray-100 text-gray-700' },
}

export default function ExamList() {
  const [filter, setFilter] = useState('all')

  const filteredExams = filter === 'all'
    ? mockExams
    : mockExams.filter(exam => exam.status === filter)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">考试列表</h1>
      </div>

      {/* 筛选 */}
      <div className="flex gap-2">
        {['all', 'available', 'upcoming', 'completed'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === status
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 hover:bg-gray-100'
            }`}
          >
            {status === 'all' ? '全部' : statusMap[status].label}
          </button>
        ))}
      </div>

      {/* 考试列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredExams.map((exam, index) => (
          <motion.div
            key={exam.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{exam.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{exam.description}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusMap[exam.status].color}`}>
                {statusMap[exam.status].label}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <FiClock className="w-4 h-4" />
                {exam.duration}分钟
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <FiFileText className="w-4 h-4" />
                {exam.questionCount}题
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <FiUsers className="w-4 h-4" />
                {exam.totalScore}分
              </div>
            </div>

            <div className="text-sm text-gray-500 mb-4">
              {exam.startTime} - {exam.endTime}
            </div>

            {exam.status === 'completed' ? (
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-primary-600">{exam.score}分</span>
                <Link
                  to={`/exams/${exam.id}`}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  查看详情
                </Link>
              </div>
            ) : exam.status === 'available' ? (
              <Link
                to={`/exams/${exam.id}`}
                className="flex items-center justify-center gap-2 w-full py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                <FiPlay className="w-4 h-4" />
                开始考试
              </Link>
            ) : (
              <button
                disabled
                className="w-full py-3 bg-gray-100 text-gray-400 rounded-lg cursor-not-allowed"
              >
                等待开始
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  )
}