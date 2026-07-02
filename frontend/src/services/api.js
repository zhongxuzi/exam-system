import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth-storage')
    if (token) {
      try {
        const parsed = JSON.parse(token)
        if (parsed.state?.token) {
          config.headers.Authorization = `Bearer ${parsed.state.token}`
        }
      } catch (e) {
        // ignore
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.detail || error.message || '请求失败'

    if (error.response?.status === 401) {
      localStorage.removeItem('auth-storage')
      window.location.href = '/login'
      toast.error('登录已过期，请重新登录')
    } else if (error.response?.status === 403) {
      toast.error('没有权限执行此操作')
    } else if (error.response?.status === 404) {
      toast.error('请求的资源不存在')
    } else if (error.response?.status >= 500) {
      toast.error('服务器错误，请稍后重试')
    } else {
      toast.error(message)
    }

    return Promise.reject(error)
  }
)

export default api