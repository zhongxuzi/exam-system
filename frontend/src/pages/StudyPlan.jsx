import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FiPlus, FiTrash2, FiCheckSquare, FiSquare, FiCalendar, FiX } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'

export default function StudyPlan() {
  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [view, setView] = useState('list')  // 'list' | 'calendar'
  const [calendarData, setCalendarData] = useState({})
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [form, setForm] = useState({
    title: '',
    description: '',
    tasks: [{ id: '1', name: '', completed: false }],
    start_date: '',
    end_date: ''
  })

  useEffect(() => {
    load()
    loadCalendar()
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/plans/')
      setPlans(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally {
      setLoading(false)
    }
  }

  const loadCalendar = async () => {
    try {
      const res = await api.get('/plans/calendar')
      setCalendarData(res.data || {})
    } catch (e) {}
  }

  const openCreate = () => {
    setForm({
      title: '',
      description: '',
      tasks: [{ id: '1', name: '', completed: false }],
      start_date: '',
      end_date: ''
    })
    setShowForm(true)
  }

  const addTaskInput = () => {
    setForm(prev => ({
      ...prev,
      tasks: [...prev.tasks, { id: String(Date.now()), name: '', completed: false }]
    }))
  }

  const updateTaskName = (idx, val) => {
    setForm(prev => {
      const tasks = [...prev.tasks]
      tasks[idx] = { ...tasks[idx], name: val }
      return { ...prev, tasks }
    })
  }

  const removeTaskInput = (idx) => {
    setForm(prev => ({
      ...prev,
      tasks: prev.tasks.filter((_, i) => i !== idx)
    }))
  }

  const submitForm = async (e) => {
    e.preventDefault()
    const tasks = form.tasks.filter(t => t.name.trim()).map((t, i) => ({
      id: t.id || String(i + 1),
      name: t.name.trim(),
      completed: false
    }))
    if (!form.title.trim()) {
      toast.error('请填写标题')
      return
    }
    try {
      await api.post('/plans/', {
        title: form.title,
        description: form.description,
        tasks,
        start_date: form.start_date || null,
        end_date: form.end_date || null
      })
      toast.success('创建成功')
      setShowForm(false)
      load()
    } catch (e) {}
  }

  const toggleTask = async (plan, taskId) => {
    const newTasks = plan.tasks.map(t =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    )
    const completedCount = newTasks.filter(t => t.completed).length
    const progress = newTasks.length ? Math.round((completedCount / newTasks.length) * 100) : 0
    setPlans(prev => prev.map(p => p.plan_id === plan.plan_id
      ? { ...p, tasks: newTasks, progress }
      : p))
    try {
      await api.put(`/plans/${plan.plan_id}`, { tasks: newTasks })
    } catch (e) {
      // 回滚
      load()
    }
  }

  const deletePlan = async (plan) => {
    if (!window.confirm('确定要删除这个学习计划吗？')) return
    try {
      await api.delete(`/plans/${plan.plan_id}`)
      setPlans(prev => prev.filter(p => p.plan_id !== plan.plan_id))
      toast.success('已删除')
    } catch (e) {}
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">学习计划</h1>
          <div className="flex gap-2">
            <button onClick={() => setView('list')} className={`px-3 py-1 rounded-lg text-sm ${view === 'list' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>列表</button>
            <button onClick={() => { setView('calendar'); loadCalendar() }} className={`px-3 py-1 rounded-lg text-sm ${view === 'calendar' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>日历</button>
          </div>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          <FiPlus className="w-4 h-4" /> 创建计划
        </button>
      </div>

      {view === 'list' && (loading ? (
        <LoadingSpinner />
      ) : plans.length === 0 ? (
        <EmptyState title="暂无计划" description="创建学习计划，追踪学习进度" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((plan, idx) => (
            <motion.div
              key={plan.plan_id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.03 }}
              className="bg-white rounded-lg shadow p-5 space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900">{plan.title}</h3>
                  {plan.description && (
                    <p className="text-sm text-gray-500 mt-1">{plan.description}</p>
                  )}
                </div>
                <button
                  onClick={() => deletePlan(plan)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>

              {(plan.start_date || plan.end_date) && (
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <FiCalendar className="w-3 h-3" />
                  {plan.start_date || '?'} ~ {plan.end_date || '?'}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="text-gray-600">进度</span>
                  <span className="text-primary-600 font-medium">{plan.progress || 0}%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-500 transition-all"
                    style={{ width: `${plan.progress || 0}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                {(plan.tasks || []).map(task => (
                  <button
                    key={task.id}
                    onClick={() => toggleTask(plan, task.id)}
                    className="flex items-center gap-2 w-full text-left px-2 py-1.5 rounded hover:bg-gray-50"
                  >
                    {task.completed ? (
                      <FiCheckSquare className="w-4 h-4 text-primary-600" />
                    ) : (
                      <FiSquare className="w-4 h-4 text-gray-400" />
                    )}
                    <span className={`text-sm ${task.completed ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                      {task.name}
                    </span>
                  </button>
                ))}
                {(!plan.tasks || plan.tasks.length === 0) && (
                  <p className="text-xs text-gray-400">暂无任务</p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      ))}

      {view === 'calendar' && (
        <div className="bg-white rounded-lg shadow p-5">
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))} className="p-2 hover:bg-gray-100 rounded">&lt;</button>
            <h3 className="font-semibold">{currentMonth.getFullYear()}年{currentMonth.getMonth() + 1}月</h3>
            <button onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))} className="p-2 hover:bg-gray-100 rounded">&gt;</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {['日','一','二','三','四','五','六'].map(d => <div key={d} className="py-2 font-medium text-gray-500">{d}</div>)}
            {(() => {
              const year = currentMonth.getFullYear()
              const month = currentMonth.getMonth()
              const firstDay = new Date(year, month, 1).getDay()
              const daysInMonth = new Date(year, month + 1, 0).getDate()
              const cells = []
              for (let i = 0; i < firstDay; i++) cells.push(<div key={`e${i}`} />)
              for (let d = 1; d <= daysInMonth; d++) {
                const dateKey = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`
                const dayPlans = calendarData[dateKey] || []
                cells.push(
                  <div key={d} className={`p-2 rounded-lg min-h-[60px] ${dayPlans.length > 0 ? 'bg-primary-50' : 'hover:bg-gray-50'}`}>
                    <div className="font-medium text-gray-700">{d}</div>
                    {dayPlans.map((p, i) => (
                      <div key={i} className="text-[10px] text-primary-600 truncate mt-0.5" title={`${p.title} ${p.progress}%`}>{p.title}</div>
                    ))}
                  </div>
                )
              }
              return cells
            })()}
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <form onSubmit={submitForm} className="p-6 space-y-4">
              <h2 className="text-xl font-bold">创建学习计划</h2>

              <div>
                <label className="block text-sm text-gray-700 mb-1">标题</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">描述</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">开始日期</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">结束日期</label>
                  <input
                    type="date"
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">任务列表</label>
                <div className="space-y-2">
                  {form.tasks.map((t, i) => (
                    <div key={t.id} className="flex gap-2">
                      <input
                        value={t.name}
                        onChange={(e) => updateTaskName(i, e.target.value)}
                        placeholder={`任务 ${i + 1}`}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                      />
                      {form.tasks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeTaskInput(i)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <FiX className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addTaskInput}
                  className="mt-2 flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700"
                >
                  <FiPlus className="w-4 h-4" /> 添加任务
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
                >
                  创建
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
