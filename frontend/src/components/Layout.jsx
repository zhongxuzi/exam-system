import { useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import { FiMenu, FiX, FiLogOut, FiUser, FiSettings } from 'react-icons/fi'
import { RiDashboardLine, RiBookReadLine, RiFileListLine, RiHeartLine, RiErrorWarningLine, RiCalendarLine, RiRobot2Line, RiBarChart2Line, RiMessage2Line, RiMindMap, RiShareLine, RiCodeLine } from 'react-icons/ri'

const navItems = [
  { path: '/', icon: RiDashboardLine, label: '仪表盘' },
  { path: '/questions', icon: RiBookReadLine, label: '题库' },
  { path: '/exams', icon: RiFileListLine, label: '考试' },
  { path: '/favorites', icon: RiHeartLine, label: '收藏' },
  { path: '/wrong-questions', icon: RiErrorWarningLine, label: '错题本' },
  { path: '/study-plan', icon: RiCalendarLine, label: '学习计划' },
  { path: '/ai-assistant', icon: RiRobot2Line, label: 'AI 助手' },
  { path: '/analytics', icon: RiBarChart2Line, label: '学习分析' },
  { path: '/knowledge-points', icon: RiMindMap, label: '知识点' },
  { path: '/comments', icon: RiMessage2Line, label: '教师批注' },
  { path: '/social', icon: RiShareLine, label: '学习社区' },
  { path: '/dev-logs', icon: RiCodeLine, label: '开发记录' },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-[#fafafa]">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      <aside className={`fixed top-0 left-0 z-50 h-full w-60 bg-white border-r border-gray-100 transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-3 h-16 px-5 border-b border-gray-100">
          <div className="w-8 h-8 bg-rose-500 rounded-xl flex items-center justify-center">
            <RiBookReadLine className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold text-gray-900">考试题库</span>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden ml-auto p-2 rounded-lg hover:bg-gray-100">
            <FiX className="w-4 h-4" />
          </button>
        </div>

        <nav className="p-3 space-y-0.5 overflow-y-auto h-[calc(100%-4rem)]">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                  isActive
                    ? 'bg-rose-50 text-rose-600 font-medium'
                    : 'text-gray-600 hover:bg-gray-50'
                }`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:ml-60">
        <header className="sticky top-0 z-30 h-14 bg-white/80 backdrop-blur-md border-b border-gray-100">
          <div className="flex items-center justify-between h-full px-5">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-gray-100">
              <FiMenu className="w-5 h-5 text-gray-600" />
            </button>

            <div className="flex-1" />

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-gray-100 transition-colors"
              >
                <div className="w-7 h-7 bg-rose-100 rounded-xl flex items-center justify-center">
                  <span className="text-xs font-semibold text-rose-600">{user?.name?.charAt(0) || 'U'}</span>
                </div>
                <span className="hidden sm:block text-sm text-gray-700">{user?.name || '用户'}</span>
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-44 bg-white rounded-2xl shadow-lg border border-gray-100 py-1.5 overflow-hidden"
                  >
                    <NavLink
                      to="/profile"
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <FiUser className="w-4 h-4" />
                      个人资料
                    </NavLink>
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-rose-500 hover:bg-rose-50"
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

        <main className="p-5 max-w-7xl mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
