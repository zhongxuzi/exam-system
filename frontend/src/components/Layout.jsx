import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import api from '../services/api'
import {
  FiHome, FiBook, FiFileText, FiHeart, FiXCircle,
  FiCalendar, FiMessageSquare, FiUser, FiLogOut,
  FiMenu, FiX, FiChevronDown, FiBarChart2, FiMessageCircle,
  FiMap, FiShare2, FiCode, FiAward, FiUsers
} from 'react-icons/fi'

const allNavItems = [
  { path: '/', icon: FiHome, label: '仪表盘', roles: ['*'] },
  { path: '/questions', icon: FiBook, label: '题库', roles: ['*'] },
  { path: '/exams', icon: FiFileText, label: '考试', roles: ['*'] },
  { path: '/favorites', icon: FiHeart, label: '收藏', roles: ['*'] },
  { path: '/wrong-questions', icon: FiXCircle, label: '错题本', roles: ['*'] },
  { path: '/study-plan', icon: FiCalendar, label: '学习计划', roles: ['*'] },
  { path: '/ai-assistant', icon: FiMessageSquare, label: 'AI 助手', roles: ['*'] },
  { path: '/analytics', icon: FiBarChart2, label: '学习分析', roles: ['*'] },
  { path: '/knowledge-points', icon: FiMap, label: '知识点', roles: ['*'] },
  { path: '/comments', icon: FiMessageCircle, label: '教师批注', roles: ['*'] },
  { path: '/social', icon: FiShare2, label: '学习社区', roles: ['*'] },
  { path: '/ranking', icon: FiAward, label: '成绩排名', roles: ['*'] },
  { path: '/report', icon: FiFileText, label: '学习报告', roles: ['*'] },
  { path: '/admin/users', icon: FiUsers, label: '用户管理', roles: ['admin', 'developer'] },
  { path: '/dev-logs', icon: FiCode, label: '开发记录', roles: ['*'] },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [commentUnread, setCommentUnread] = useState(0)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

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

  const navItems = allNavItems.filter(
    (i) => i.roles.includes('*') || (user?.role && i.roles.includes(user.role))
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 lg:translate-x-0 flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 flex-shrink-0">
          <h1 className="text-xl font-bold text-primary-600">考试题库</h1>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-md hover:bg-gray-100"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1 overflow-y-auto flex-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-600'
                    : 'text-gray-600 hover:bg-gray-100'
                }`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
              {item.path === '/comments' && commentUnread > 0 && (
                <span className="ml-auto bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{commentUnread}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {user && (
          <div className="p-4 border-t border-gray-200 text-xs text-gray-500 flex-shrink-0">
            当前角色：<span className="text-primary-600 font-medium">{user.role === 'admin' ? '管理员' : user.role === 'teacher' ? '教师' : user.role === 'developer' ? '开发者' : '学生'}</span>
          </div>
        )}
      </aside>

      <div className="lg:ml-64">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-gray-200">
          <div className="flex items-center justify-between h-full px-6">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md hover:bg-gray-100"
            >
              <FiMenu className="w-5 h-5" />
            </button>

            <div className="flex-1" />

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100"
              >
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center">
                  <span className="text-sm font-medium text-primary-600">
                    {user?.name?.charAt(0) || 'U'}
                  </span>
                </div>
                <span className="hidden sm:block text-sm font-medium text-gray-700">
                  {user?.name || '用户'}
                </span>
                <FiChevronDown className="w-4 h-4 text-gray-500" />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1"
                  >
                    <NavLink
                      to="/profile"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <FiUser className="w-4 h-4" />
                      个人资料
                    </NavLink>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <FiLogOut className="w-4 h-4" />
                      退出登录
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
