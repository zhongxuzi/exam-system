import React, { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './stores/authStore'
import Layout from './components/Layout'

// 路由懒加载
const Login = lazy(() => import('./pages/Login'))
const Register = lazy(() => import('./pages/Register'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const QuestionBank = lazy(() => import('./pages/QuestionBank'))
const ExamList = lazy(() => import('./pages/ExamList'))
const ExamPage = lazy(() => import('./pages/ExamPage'))
const Favorites = lazy(() => import('./pages/Favorites'))
const WrongQuestions = lazy(() => import('./pages/WrongQuestions'))
const StudyPlan = lazy(() => import('./pages/StudyPlan'))
const AIAssistant = lazy(() => import('./pages/AIAssistant'))
const Profile = lazy(() => import('./pages/Profile'))
const Analytics = lazy(() => import('./pages/Analytics'))
const Comments = lazy(() => import('./pages/Comments'))
const KnowledgePoints = lazy(() => import('./pages/KnowledgePoints'))
const Social = lazy(() => import('./pages/Social'))
const DevLogs = lazy(() => import('./pages/DevLogs'))
const AdminUsers = lazy(() => import('./pages/AdminUsers'))
const Ranking = lazy(() => import('./pages/Ranking'))
const Report = lazy(() => import('./pages/Report'))
const AIConfig = lazy(() => import('./pages/AIConfig'))

function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-gray-400 text-lg animate-pulse">加载中...</div>
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated, isChecking, token } = useAuthStore()
  if (token && !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return children
}

function RoleRoute({ roles, children }) {
  const { user } = useAuthStore()
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return children
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch(error, errorInfo) {
    // 上报错误到监控服务
    console.error('ErrorBoundary caught an error:', error, errorInfo)
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">页面出现错误</h2>
            <p className="text-gray-500 mb-4">请刷新页面重试</p>
            <button onClick={() => window.location.reload()} className="px-4 py-2 bg-primary-600 text-white rounded-lg">
              刷新页面
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function App() {
  const checkAuth = useAuthStore((s) => s.checkAuth)

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  return (
    <ErrorBoundary><Router>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <Routes>
        <Route path="/login" element={<Suspense fallback={<LoadingFallback />}><Login /></Suspense>} />
        <Route path="/register" element={<Suspense fallback={<LoadingFallback />}><Register /></Suspense>} />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Suspense fallback={<LoadingFallback />}><Dashboard /></Suspense>} />
          <Route path="questions" element={<Suspense fallback={<LoadingFallback />}><QuestionBank /></Suspense>} />
          <Route path="exams" element={<Suspense fallback={<LoadingFallback />}><ExamList /></Suspense>} />
          <Route path="exams/:id" element={<Suspense fallback={<LoadingFallback />}><ExamPage /></Suspense>} />
          <Route path="favorites" element={<Suspense fallback={<LoadingFallback />}><Favorites /></Suspense>} />
          <Route path="wrong-questions" element={<Suspense fallback={<LoadingFallback />}><WrongQuestions /></Suspense>} />
          <Route path="study-plan" element={<Suspense fallback={<LoadingFallback />}><StudyPlan /></Suspense>} />
          <Route path="ai-assistant" element={<Suspense fallback={<LoadingFallback />}><AIAssistant /></Suspense>} />
          <Route path="analytics" element={<Suspense fallback={<LoadingFallback />}><Analytics /></Suspense>} />
          <Route path="comments" element={<Suspense fallback={<LoadingFallback />}><Comments /></Suspense>} />
          <Route path="knowledge-points" element={<Suspense fallback={<LoadingFallback />}><KnowledgePoints /></Suspense>} />
          <Route path="social" element={<Suspense fallback={<LoadingFallback />}><Social /></Suspense>} />
          <Route path="dev-logs" element={<RoleRoute roles={['admin', 'developer']}><Suspense fallback={<LoadingFallback />}><DevLogs /></Suspense></RoleRoute>} />
          <Route path="admin/users" element={<RoleRoute roles={['admin', 'developer']}><Suspense fallback={<LoadingFallback />}><AdminUsers /></Suspense></RoleRoute>} />
          <Route path="ranking" element={<Suspense fallback={<LoadingFallback />}><Ranking /></Suspense>} />
          <Route path="report" element={<Suspense fallback={<LoadingFallback />}><Report /></Suspense>} />
          <Route path="ai-config" element={<RoleRoute roles={['admin', 'developer']}><Suspense fallback={<LoadingFallback />}><AIConfig /></Suspense></RoleRoute>} />
          <Route path="profile" element={<Suspense fallback={<LoadingFallback />}><Profile /></Suspense>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router></ErrorBoundary>
  )
}

export default App
