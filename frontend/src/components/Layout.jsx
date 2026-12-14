import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import { ws } from '../services/websocket'
import api from '../services/api'
import {
  FiHome, FiBook, FiFileText, FiHeart, FiXCircle,
  FiCalendar, FiMessageSquare, FiUser, FiLogOut,
  FiMenu, FiX, FiChevronDown, FiBarChart2, FiMessageCircle,
  FiMap, FiShare2, FiCode, FiAward, FiUsers, FiBell, FiSearch, FiSettings, FiCpu
} from 'react-icons/fi'

const allNavItems = [
  { path: '/', icon: FiHome, label: '仪表盘', roles: ['*'], category: '概览' },
  { path: '/questions', icon: FiBook, label: '题库管理', roles: ['*'], category: '学习' },
  { path: '/exams', icon: FiFileText, label: '考试中心', roles: ['*'], category: '学习' },
  { path: '/favorites', icon: FiHeart, label: '我的收藏', roles: ['*'], category: '学习' },
  { path: '/wrong-questions', icon: FiXCircle, label: '错题本', roles: ['*'], category: '学习' },
  { path: '/study-plan', icon: FiCalendar, label: '学习计划', roles: ['*'], category: '学习' },
  { path: '/ai-assistant', icon: FiMessageSquare, label: 'AI 助手', roles: ['*'], category: '智能' },
  { path: '/ai-config', icon: FiCpu, label: 'AI 配置', roles: ['admin', 'developer'], category: '智能' },
  { path: '/knowledge-points', icon: FiMap, label: '知识点图谱', roles: ['*'], category: '智能' },
  { path: '/analytics', icon: FiBarChart2, label: '学习分析', roles: ['*'], category: '数据' },
  { path: '/ranking', icon: FiAward, label: '成绩排名', roles: ['*'], category: '数据' },
  { path: '/report', icon: FiFileText, label: '学习报告', roles: ['*'], category: '数据' },
  { path: '/comments', icon: FiMessageCircle, label: '教师批注', roles: ['*'], category: '互动' },
  { path: '/social', icon: FiShare2, label: '学习社区', roles: ['*'], category: '互动' },
  { path: '/admin/users', icon: FiUsers, label: '用户管理', roles: ['admin', 'developer'], category: '系统' },
  { path: '/dev-logs', icon: FiCode, label: '开发记录', roles: ['admin', 'developer'], category: '系统' },
]

const categoryOrder = ['概览', '学习', '智能', '数据', '互动', '系统']

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [commentUnread, setCommentUnread] = useState(0)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  useEffect(() => {
    const loadUnread = async () => {
      try {
        const res = await api.get('/comments/unread-count')
        setCommentUnread(res.data?.count || 0)
      } catch (e) {}
    }
    loadUnread()
    const timer = setInterval(loadUnread, 30000)
    return () => clearInterval(timer)
  }, [])

  // 连接 WebSocket（实时通知）
  useEffect(() => {
    const token = useAuthStore.getState().token
    const userId = user?.user_id
    if (token && userId) {
      ws.connect(userId, token)
    }
    return () => ws.disconnect()
  }, [user?.user_id])

  useEffect(() => {
    setSidebarOpen(false)
  }, [location.pathname])

  const navItems = allNavItems.filter(
    (i) => i.roles.includes('*') || (user?.role && i.roles.includes(user.role))
  )

  const groupedNav = categoryOrder.map(cat => ({
    category: cat,
    items: navItems.filter(i => i.category === cat)
  })).filter(g => g.items.length > 0)

  const roleLabel = { admin: '管理员', teacher: '教师', developer: '开发者', student: '学生' }
  const roleColor = { admin: 'from-red-500 to-pink-500', teacher: 'from-blue-500 to-cyan-500', developer: 'from-purple-500 to-indigo-500', student: 'from-green-500 to-emerald-500' }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      {/* 移动端遮罩 */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* 侧边栏 */}
      <aside className={`fixed top-0 left-0 z-50 h-full w-72 transform transition-all duration-300 ease-out lg:translate-x-0 flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: 'linear-gradient(180deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%)' }}
      >
        {/* Logo 区域 */}
        <div className="flex items-center gap-3 h-20 px-6 border-b border-white/10 flex-shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-purple-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <FiBook className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-wide">智慧题库</h1>
            <p className="text-[10px] text-indigo-300/60 tracking-widest uppercase">Smart Exam System</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden ml-auto p-2 rounded-lg hover:bg-white/10 text-white/60"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {/* 导航 */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          {groupedNav.map(({ category, items }) => (
            <div key={category}>
              <p className="px-3 mb-2 text-[11px] font-semibold text-indigo-300/40 uppercase tracking-widest">
                {category}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative ${
                        isActive
                          ? 'bg-white/15 text-white shadow-lg shadow-indigo-500/10'
                          : 'text-indigo-200/60 hover:bg-white/8 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.div
                            layoutId="activeNav"
                            className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-indigo-400 rounded-r-full"
                            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                          />
                        )}
                        <item.icon className={`w-[18px] h-[18px] flex-shrink-0 transition-colors ${isActive ? 'text-indigo-300' : 'text-indigo-300/40 group-hover:text-indigo-300/70'}`} />
                        <span className="text-sm font-medium">{item.label}</span>
                        {item.path === '/comments' && commentUnread > 0 && (
                          <span className="ml-auto bg-red-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                            {commentUnread}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* 用户信息 */}
        {user && (
          <div className="p-4 border-t border-white/10 flex-shrink-0">
            <div className="flex items-center gap-3 px-2">
              <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${roleColor[user.role] || 'from-gray-400 to-gray-500'} flex items-center justify-center text-white text-sm font-bold shadow-lg`}>
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.name || '用户'}</p>
                <p className="text-[11px] text-indigo-300/50">{roleLabel[user.role] || '学生'}</p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* 主内容区 */}
      <div className="lg:ml-72">
        {/* 顶部栏 */}
        <header className="sticky top-0 z-30 h-16 bg-white/80 backdrop-blur-xl border-b border-gray-200/50">
          <div className="flex items-center justify-between h-full px-6">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-gray-100 text-gray-600"
            >
              <FiMenu className="w-5 h-5" />
            </button>

            <div className="flex-1 max-w-md mx-4 lg:mx-0">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索题目、考试..."
                  className="w-full pl-10 pr-4 py-2 bg-gray-100/80 border-0 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="relative p-2.5 rounded-xl hover:bg-gray-100 text-gray-500 transition-colors">
                <FiBell className="w-5 h-5" />
                {commentUnread > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
                )}
              </button>

              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 pr-3 rounded-xl hover:bg-gray-100 transition-colors"
                >
                  <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${roleColor[user?.role] || 'from-gray-400 to-gray-500'} flex items-center justify-center text-white text-xs font-bold`}>
                    {user?.name?.charAt(0) || 'U'}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-gray-700">
                    {user?.name || '用户'}
                  </span>
                  <FiChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{user?.email}</p>
                      </div>
                      <NavLink
                        to="/profile"
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <FiUser className="w-4 h-4 text-gray-400" />
                        个人资料
                      </NavLink>
                      <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <FiLogOut className="w-4 h-4" />
                        退出登录
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </header>

        {/* 页面内容 */}
        <main className="p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* 点击外部关闭用户菜单 */}
      {userMenuOpen && (
        <div className="fixed inset-0 z-20" onClick={() => setUserMenuOpen(false)} />
      )}
    </div>
  )
}
