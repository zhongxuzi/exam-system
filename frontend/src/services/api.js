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
    let message = '请求失败'
    const detail = error.response?.data?.detail
    if (Array.isArray(detail)) {
      message = detail.map(d => d.msg).filter(Boolean).join('; ') || '参数验证失败'
    } else if (typeof detail === 'string') {
      message = detail
    } else if (error.message) {
      message = error.message
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('auth-storage')
      window.location.href = '/login'
      return Promise.reject(error)
    } else if (error.response?.status === 403) {
      // 静默处理，由页面自行展示
    } else if (error.response?.status === 422) {
      toast.error(message)
    } else {
      toast.error(message)
    }

    return Promise.reject(error)
  }
)

export default api