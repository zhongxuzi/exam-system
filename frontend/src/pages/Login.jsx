import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthStore } from '../stores/authStore'
import toast from 'react-hot-toast'
import { FiMail, FiLock, FiArrowRight, FiBookOpen } from 'react-icons/fi'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const { login, isLoading } = useAuthStore()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error('请填写邮箱和密码')
      return
    }
    const result = await login(email, password)
    if (result.success) {
      toast.success('登录成功')
      navigate('/')
    } else {
      toast.error(result.error)
    }
  }

  const fillTest = (e, p) => { setEmail(e); setPassword(p) }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 40%, #312e81 100%)' }}
    >
      {/* 背景装饰 */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 rounded-full blur-3xl" />
        {/* 网格背景 */}
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0)',
          backgroundSize: '40px 40px'
        }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-400 to-purple-400 shadow-2xl shadow-indigo-500/30 mb-4">
            <FiBookOpen className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight">智慧题库</h1>
          <p className="text-indigo-300/60 text-sm mt-1">Smart Exam System</p>
        </motion.div>

        {/* 登录卡片 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white/10 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/20 p-8"
        >
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-white">欢迎回来</h2>
            <p className="text-indigo-200/50 text-sm mt-1">登录您的账号继续学习</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-indigo-200/70 mb-2">邮箱地址</label>
              <div className="relative">
                <FiMail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300/40" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-white/10 border border-white/10 rounded-xl text-white placeholder-indigo-300/30 focus:outline-none focus:border-indigo-400/50 focus:bg-white/15 transition-all text-sm"
                  placeholder="请输入邮箱"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-indigo-200/70 mb-2">密码</label>
              <div className="relative">
                <FiLock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-300/40" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3.5 bg-white/10 border border-white/10 rounded-xl text-white placeholder-indigo-300/30 focus:outline-none focus:border-indigo-400/50 focus:bg-white/15 transition-all text-sm"
                  placeholder="请输入密码"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-xl font-semibold hover:from-indigo-400 hover:to-purple-400 focus:ring-4 focus:ring-indigo-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/30"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  登录中...
                </span>
              ) : (
                <>
                  登录 <FiArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-indigo-200/40">
              还没有账号？{' '}
              <Link to="/register" className="text-indigo-300 hover:text-white font-medium transition-colors">
                立即注册
              </Link>
            </p>
          </div>
        </motion.div>

        {/* 测试账号 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-6 grid grid-cols-3 gap-2"
        >
          {[
            { label: '管理员', email: 'admin@example.com', pwd: 'admin123', color: 'from-red-500/20 to-pink-500/20 border-red-500/20' },
            { label: '教师', email: 'teacher@example.com', pwd: 'teacher123', color: 'from-blue-500/20 to-cyan-500/20 border-blue-500/20' },
            { label: '学生', email: 'student@example.com', pwd: 'student123', color: 'from-green-500/20 to-emerald-500/20 border-green-500/20' },
          ].map((t) => (
            <button
              key={t.label}
              onClick={() => fillTest(t.email, t.pwd)}
              className={`p-3 rounded-xl bg-gradient-to-br ${t.color} border backdrop-blur-sm hover:scale-105 transition-transform`}
            >
              <p className="text-xs font-semibold text-white">{t.label}</p>
              <p className="text-[10px] text-indigo-200/40 mt-0.5 truncate">{t.email}</p>
            </button>
          ))}
        </motion.div>
      </motion.div>
    </div>
  )
}
