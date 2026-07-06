import React, { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAuthStore } from './stores/authStore'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import QuestionBank from './pages/QuestionBank'
import ExamList from './pages/ExamList'
import ExamPage from './pages/ExamPage'
import Favorites from './pages/Favorites'
import WrongQuestions from './pages/WrongQuestions'
import StudyPlan from './pages/StudyPlan'
import AIAssistant from './pages/AIAssistant'
import Profile from './pages/Profile'
import Analytics from './pages/Analytics'
import Comments from './pages/Comments'
import KnowledgePoints from './pages/KnowledgePoints'
import Social from './pages/Social'
import DevLogs from './pages/DevLogs'
import AdminUsers from './pages/AdminUsers'
import Ranking from './pages/Ranking'
import Report from './pages/Report'
import AIConfig from './pages/AIConfig'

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

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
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
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="questions" element={<QuestionBank />} />
          <Route path="exams" element={<ExamList />} />
          <Route path="exams/:id" element={<ExamPage />} />
          <Route path="favorites" element={<Favorites />} />
          <Route path="wrong-questions" element={<WrongQuestions />} />
          <Route path="study-plan" element={<StudyPlan />} />
          <Route path="ai-assistant" element={<AIAssistant />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="comments" element={<Comments />} />
          <Route path="knowledge-points" element={<KnowledgePoints />} />
          <Route path="social" element={<Social />} />
          <Route path="dev-logs" element={<DevLogs />} />
          <Route path="admin/users" element={<AdminUsers />} />
          <Route path="ranking" element={<Ranking />} />
          <Route path="report" element={<Report />} />
          <Route path="ai-config" element={<AIConfig />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router></ErrorBoundary>
  )
}

export default App
