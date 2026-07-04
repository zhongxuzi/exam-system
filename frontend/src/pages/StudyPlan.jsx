import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiCalendar, FiPlus, FiCheck, FiTrash2 } from 'react-icons/fi'
import toast from 'react-hot-toast'
import api from '../services/api'

export default function StudyPlan() {
  const [plans, setPlans] = useState([])
  const [showAdd, setShowAdd] = useState(false)
  const [newPlan, setNewPlan] = useState({ title: '', schedule: 'daily', tasks: [''] })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPlans()
  }, [])

  const fetchPlans = async () => {
    try {
      const res = await api.get('/plans')
      setPlans(res.data || [])
    } catch (err) {
      console.error('Failed to fetch plans:', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleTask = async (planId, taskIndex) => {
    const plan = plans.find(p => p.plan_id === planId)
    if (!plan) return
    const tasks = [...(plan.tasks || [])]
    tasks[taskIndex] = { ...tasks[taskIndex], completed: !tasks[taskIndex]?.completed }
    try {
      await api.put(`/plans/${planId}`, {
        title: plan.title,
        tasks: tasks,
        schedule: plan.schedule
      })
      setPlans(prev => prev.map(p => p.plan_id === planId ? { ...p, tasks } : p))
    } catch (err) {
      toast.error('更新失败')
    }
  }

  const addPlan = async () => {
    if (!newPlan.title) {
      toast.error('请输入计划名称')
      return
    }
    const tasks = newPlan.tasks.filter(t => t).map(name => ({ name, completed: false }))
    if (tasks.length === 0) {
      toast.error('请添加至少一个任务')
      return
    }
    try {
      const res = await api.post('/plans', {
        title: newPlan.title,
        schedule: newPlan.schedule,
        tasks: tasks
      })
      setPlans(prev => [...prev, res.data])
      setNewPlan({ title: '', schedule: 'daily', tasks: [''] })
      setShowAdd(false)
      toast.success('计划创建成功')
    } catch (err) {
      toast.error('创建失败')
    }
  }

  const deletePlan = async (planId) => {
    try {
      await api.delete(`/plans/${planId}`)
      setPlans(prev => prev.filter(p => p.plan_id !== planId))
      toast.success('计划已删除')
    } catch (err) {
      toast.error('删除失败')
    }
  }

  const getProgress = (tasks) => {
    if (!tasks || tasks.length === 0) return 0
    const completed = tasks.filter(t => t.completed).length
    return Math.round((completed / tasks.length) * 100)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">学习计划</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="flex items-center gap-2 px-4 py-2 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors font-medium"
        >
          <FiPlus className="w-4 h-4" />
          新建计划
        </button>
      </div>

      {showAdd && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm"
        >
          <h2 className="text-lg font-semibold mb-4 text-gray-900">新建学习计划</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">计划名称</label>
              <input
                type="text"
                value={newPlan.title}
                onChange={(e) => setNewPlan(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
                placeholder="输入计划名称"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">计划周期</label>
              <select
                value={newPlan.schedule}
                onChange={(e) => setNewPlan(prev => ({ ...prev, schedule: e.target.value }))}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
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
                    className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-rose-400 focus:border-transparent outline-none"
                    placeholder={`任务 ${index + 1}`}
                  />
                  {index === newPlan.tasks.length - 1 && (
                    <button
                      onClick={() => setNewPlan(prev => ({ ...prev, tasks: [...prev.tasks, ''] }))}
                      className="px-3 py-2 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors text-gray-500"
                    >
                      <FiPlus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowAdd(false)}
                className="flex-1 py-2 border border-gray-200 rounded-2xl text-gray-500 hover:bg-gray-50 transition-colors"
              >
                取消
              </button>
              <button
                onClick={addPlan}
                className="flex-1 py-2 bg-rose-500 text-white rounded-2xl hover:bg-rose-600 transition-colors font-medium"
              >
                创建
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiCalendar className="w-6 h-6" />
          </div>
          加载中...
        </div>
      ) : plans.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center mx-auto mb-4">
            <FiCalendar className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-gray-400">暂无学习计划</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.plan_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{plan.title}</h3>
                  <p className="text-sm text-gray-400">
                    {plan.schedule === 'daily' ? '每日' : '每周'}计划 · {new Date(plan.created_at).toLocaleDateString('zh-CN')}
                  </p>
                </div>
                <button
                  onClick={() => deletePlan(plan.plan_id)}
                  className="p-2 text-gray-300 hover:text-red-400 hover:bg-red-50 rounded-full transition-colors"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="mb-4">
                <div className="flex items-center justify-between text-sm text-gray-400 mb-1">
                  <span>完成进度</span>
                  <span>{getProgress(plan.tasks)}%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-rose-500 rounded-full transition-all"
                    style={{ width: `${getProgress(plan.tasks)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {(plan.tasks || []).map((task, taskIdx) => (
                  <label
                    key={taskIdx}
                    className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={task.completed || false}
                      onChange={() => toggleTask(plan.plan_id, taskIdx)}
                      className="w-4 h-4 text-rose-500 rounded"
                    />
                    <span className={`flex-1 ${task.completed ? 'line-through text-gray-300' : 'text-gray-600'}`}>
                      {task.name}
                    </span>
                    {task.completed && <FiCheck className="w-4 h-4 text-rose-400" />}
                  </label>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
