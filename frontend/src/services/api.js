import axios from 'axios'
import toast from 'react-hot-toast'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

// 模块级 token 引用（避免循环依赖）
// 由 authStore 在登录/刷新时更新
let _token = null

export function setAuthToken(token) {
  _token = token
}

export function getAuthToken() {
  return _token
}

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true  // 允许发送 HttpOnly Cookie
})

// 请求拦截器：从内存中获取 token
api.interceptors.request.use(
  (config) => {
    if (_token) {
      config.headers.Authorization = `Bearer ${_token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 401 刷新队列
let isRefreshing = false
let failedQueue = []

function processQueue(error, token = null) {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

// 响应拦截器
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config
    const status = error.response?.status
    const message = error.response?.data?.detail || error.message || '请求失败'

    // 401 且不是刷新请求本身 → 尝试刷新
    if (status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/refresh')) {
      if (!_token) {
        // 没有 token，直接跳登录
        if (!window.location.pathname.startsWith('/login')) {
          toast.error('请先登录')
          setTimeout(() => { window.location.href = '/login' }, 300)
        }
        return Promise.reject(error)
      }

      if (isRefreshing) {
        // 正在刷新中，将请求加入队列等待
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          return api(originalRequest)
        })
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        // 通过 HttpOnly Cookie 刷新 token
        const refreshResponse = await api.post('/auth/refresh')
        const { access_token } = refreshResponse.data

        if (access_token) {
          _token = access_token  // 更新内存中的 token
          processQueue(null, access_token)

          originalRequest.headers.Authorization = `Bearer ${access_token}`
          return api(originalRequest)
        }
      } catch (refreshError) {
        processQueue(refreshError, null)
        // 刷新失败，退出登录
        _token = null
        // 导入 authStore 并调用 logout
        try {
          const { useAuthStore } = await import('../stores/authStore')
          useAuthStore.getState().logout()
        } catch (e) { /* ignore */ }
        if (!window.location.pathname.startsWith('/login')) {
          toast.error('登录已过期，请重新登录')
          setTimeout(() => { window.location.href = '/login' }, 500)
        }
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    // 其他错误处理
    if (status === 403) {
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