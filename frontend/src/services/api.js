import axios from 'axios'
import toast from 'react-hot-toast'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    try {
      const stored = localStorage.getItem('auth-storage')
      if (stored) {
        const parsed = JSON.parse(stored)
        const token = parsed?.state?.token
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
      }
    } catch (e) {
      // ignore
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const message = error.response?.data?.detail || error.message || '请求失败'

    if (status === 401) {
      let hasToken = false
      try {
        const stored = localStorage.getItem('auth-storage')
        if (stored) {
          const parsed = JSON.parse(stored)
          hasToken = !!parsed?.state?.token
        }
      } catch (e) { /* ignore */ }
      if (hasToken) {
        // Token 过期，清除并跳转登录
        localStorage.removeItem('auth-storage')
        if (!window.location.pathname.startsWith('/login')) {
          toast.error('登录已过期，请重新登录')
          setTimeout(() => { window.location.href = '/login' }, 500)
        }
      }
    } else if (status === 403) {
      toast.error('没有权限执行此操作')
    } else if (status === 404) {
      // 让业务处理
    } else if (status >= 500) {
      toast.error('服务器错误，请稍后重试')
    } else if (status === 400 || status === 422) {
      toast.error(typeof message === 'string' ? message : '请求参数错误')
    } else if (!error.response) {
      toast.error('网络连接失败，请检查网络')
    }

    return Promise.reject(error)
  }
)

export default api
