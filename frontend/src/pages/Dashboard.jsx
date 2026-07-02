import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import { FiBook, FiFileText, FiHeart, FiXCircle, FiTrendingUp, FiClock } from 'react-icons/fi'

const stats = [
  { label: '题目总数', value: '1,234', icon: FiBook, color: 'bg-blue-500' },
  { label: '已完成考试', value: '12', icon: FiFileText, color: 'bg-green-500' },
  { label: '收藏题目', value: '56', icon: FiHeart, color: 'bg-pink-500' },
  { label: '错题数量', value: '23', icon: FiXCircle, color: 'bg-orange-500' },
]

const recentExams = [
  { id: 1, name: '数学期中考试', score: 85, date: '2024-01-15' },
  { id: 2, name: '英语单元测试', score: 92, date: '2024-01-12' },
  { id: 3, name: '物理月考', score: 78, date: '2024-01-10' },
]

const recentActivities = [
  { id: 1, type: 'exam', text: '完成了数学期中考试', time: '2小时前' },
  { id: 2, type: 'favorite', text: '收藏了5道英语题目', time: '3小时前' },
  { id: 3, type: 'wrong', text: '添加了3道错题', time: '5小时前' },
  { id: 4, type: 'study', text: '完成了今日学习计划', time: '1天前' },
]

export default function Dashboard() {
  const { user } = useAuthStore()

  return (
    <div className="space-y-6">
      {/* 欢迎信息 */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold">欢迎回来，{user?.name || '同学'}！</h1>
        <p className="mt-2 text-primary-100">今天也要加油学习哦！</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{stat.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
              </div>
              <div className={`${stat.color} p-3 rounded-lg`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 最近考试 */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">最近考试</h2>
            <FiTrendingUp className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {recentExams.map((exam) => (
              <div key={exam.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{exam.name}</p>
                  <p className="text-sm text-gray-500">{exam.date}</p>
                </div>
                <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                  exam.score >= 90 ? 'bg-green-100 text-green-700' :
                  exam.score >= 80 ? 'bg-blue-100 text-blue-700' :
                  exam.score >= 60 ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {exam.score}分
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 最近活动 */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">最近活动</h2>
            <FiClock className="w-5 h-5 text-gray-400" />
          </div>
          <div className="space-y-4">
            {recentActivities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3">
                <div className="w-2 h-2 bg-primary-500 rounded-full mt-2" />
                <div className="flex-1">
                  <p className="text-gray-900">{activity.text}</p>
                  <p className="text-sm text-gray-500">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}