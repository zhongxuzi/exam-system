import { useState } from 'react'
import { motion } from 'framer-motion'
import { FiCalendar, FiPlus, FiCheck, FiClock, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'

const mockPlans = [
  {
    id: 1,
    title: '每日数学练习',
    tasks: [
      { id: 1, name: '完成10道函数题', completed: true },
      { id: 2, name: '复习导数公式', completed: false },
      { id: 3, name: '做一套模拟卷', completed: false },
    ],
    schedule: 'daily',
    createdAt: '2024-01-10'
  },
  {
    id: 2,
    title: '英语单词复习',
    tasks: [
      { id: 1, name: '背诵50个单词', completed: true },
      { id: 2, name: '做阅读理解', completed: true },
      { id: 3, name: '练习听力', completed: false },
    ],
    schedule: 'daily',
    createdAt: '2024-01-08'
  },
  {
    id: 3,
    title: '物理周复习',
    tasks: [
      { id: 1, name: '复习力学公式', completed: false },
      { id: 2, name: '做实验报告', completed: false },
      { id: 3, name: '预习电磁学', completed: false },
    ],
    schedule: 'weekly',
    createdAt: '2024-01-05'
  },
]

export default function StudyPlan() {
  const [plans, setPlans] = useState(mockPlans)
  const [showAdd, setShowAdd] = useState(false)
  const [newPlan, setNewPlan] = useState({ title: '', schedule: 'daily', tasks: [''] })

  const toggleTask = (planId, taskId) => {
    setPlans(prev =>
      prev.map(plan =>
        plan.id === planId
          ? {
              ...plan,
              tasks: plan.tasks.map(task =>
                task.id === taskId ? { ...task, completed: !task.completed } : task
              )
            }
          : plan
      )
    )
  }

  const addPlan = () => {
    if (!newPlan.title) {
      toast.error('请输入计划名称')
      return
    }

    const plan = {
      id: Date.now(),
      title: newPlan.title,
      schedule: newPlan.schedule,
      tasks: newPlan.tasks.filter(t => t).map((name, i) => ({ id: i + 1, name, completed: false })),
      createdAt: new Date().toISOString().split('T')[0]
    }

    setPlans(prev => [...prev, plan])
    setNewPlan({ title: '', schedule: 'daily', tasks: [''] })
    setShowAdd(false)
    toast.success('计划创建成功')
  }

  const deletePlan = (planId) => {
    setPlans(prev => prev.filter(p => p.id !== planId))
    toast.success('计划已删除')
  }

  const getProgress = (tasks) => {
    const completed = tasks.filter(t => t.completed).length
    return Math.round((completed / tasks.length) * 100)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习计划</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <FiPlus className="w-4 h-4" />
          新建计划
        </button>
      </div>

      {/* 添加计划对话框 */}
      {showAdd && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold mb-4">新建学习计划</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">计划名称</label>
              <input
                type="text"
                value={newPlan.title}
                onChange={(e) => setNewPlan(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                placeholder="输入计划名称"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">计划周期</label>
              <select
                value={newPlan.schedule}
                onChange={(e) => setNewPlan(prev => ({ ...prev, schedule: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              >
                <option value="daily">每日</option>
                <option value="weekly">每周</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">任务列表</label>
              {newPlan.tasks.map((task, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={task}
                    onChange={(e) => {
                      const newTasks = [...newPlan.tasks]
                      newTasks[index] = e.target.value
                      setNewPlan(prev => ({ ...prev, tasks: newTasks }))
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                    placeholder={`任务 ${index + 1}`}
                  />
                  {index === newPlan.tasks.length - 1 && (
                    <button
                      onClick={() => setNewPlan(prev => ({ ...prev, tasks: [...prev.tasks, ''] }))}
                      className="px-3 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      <FiPlus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowAdd(false)}
                className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={addPlan}
                className="flex-1 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                创建
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* 计划列表 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plans.map((plan, index) => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-xl p-6 shadow-sm"
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{plan.title}</h3>
                <p className="text-sm text-gray-500">
                  {plan.schedule === 'daily' ? '每日' : '每周'}计划 · 创建于 {plan.createdAt}
                </p>
              </div>
              <button
                onClick={() => deletePlan(plan.id)}
                className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <FiTrash2 className="w-4 h-4" />
              </button>
            </div>

            {/* 进度条 */}
            <div className="mb-4">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                <span>完成进度</span>
                <span>{getProgress(plan.tasks)}%</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-600 rounded-full transition-all"
                  style={{ width: `${getProgress(plan.tasks)}%` }}
                />
              </div>
            </div>

            {/* 任务列表 */}
            <div className="space-y-2">
              {plan.tasks.map((task) => (
                <label
                  key={task.id}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={task.completed}
                    onChange={() => toggleTask(plan.id, task.id)}
                    className="w-4 h-4 text-primary-600 rounded"
                  />
                  <span className={`flex-1 ${task.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                    {task.name}
                  </span>
                  {task.completed && <FiCheck className="w-4 h-4 text-green-500" />}
                </label>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12">
          <FiCalendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">暂无学习计划</p>
        </div>
      )}
    </div>
  )
}