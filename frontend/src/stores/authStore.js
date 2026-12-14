import { create } from 'zustand'
import api, { setAuthToken } from '../services/api'

// ===== Token 持久化工具 =====
const TOKEN_KEY = 'exam_access_token'
const USER_KEY = 'exam_user_info'

function saveAuth(token, user) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  } catch (e) { /* storage full or unavailable */ }
}

function loadToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch (e) {
    return null
  }
}

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

function clearAuth() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch (e) { /* ignore */ }
}

// ===== 初始化：从 localStorage 恢复登录态 =====
const _savedToken = loadToken()
const _savedUser = loadUser()

// 同步 token 到 api 模块（模块加载时即生效）
if (_savedToken) {
  setAuthToken(_savedToken)
}

export const useAuthStore = create(
  (set, get) => ({
    user: _savedUser,
    token: _savedToken,
    isAuthenticated: !!_savedToken,
    isLoading: false,
    isChecking: false,

    login: async (email, password) => {
      set({ isLoading: true })
      try {
        const response = await api.post('/auth/login', { email, password })
        const { access_token, user } = response.data
        setAuthToken(access_token)
        saveAuth(access_token, user) // 持久化到 localStorage
        set({
          user,
          token: access_token,
          isAuthenticated: true,
          isLoading: false,
        })
        return { success: true }
      } catch (error) {
        set({ isLoading: false })
        return { success: false, error: error.response?.data?.detail || '登录失败' }
      }
    },

    register: async (userData) => {
      set({ isLoading: true })
      try {
        const response = await api.post('/auth/register', userData)
        const { access_token, user } = response.data
        setAuthToken(access_token)
        saveAuth(access_token, user) // 持久化到 localStorage
        set({
          user,
          token: access_token,
          isAuthenticated: true,
          isLoading: false,
        })
        return { success: true }
      } catch (error) {
        set({ isLoading: false })
        return { success: false, error: error.response?.data?.detail || '注册失败' }
      }
    },

    logout: () => {
      setAuthToken(null)
      clearAuth() // 清除 localStorage
      set({
        user: null,
        token: null,
        isAuthenticated: false
      })
    },

    // 刷新 token（通过 HttpOnly Cookie）
    refreshToken: async () => {
      try {
        const response = await api.post('/auth/refresh')
        const { access_token } = response.data
        if (access_token) {
          setAuthToken(access_token)
          saveAuth(access_token, get().user) // 更新 localStorage
          set({ token: access_token })
          return true
        }
      } catch (error) {
        // 刷新失败，静默处理
      }
      return false
    },

    updateProfile: async (userData) => {
      try {
        const response = await api.put('/auth/profile', userData)
        set({ user: response.data })
        saveAuth(get().token, response.data) // 更新 localStorage 中的用户信息
        return { success: true }
      } catch (error) {
        return { success: false, error: error.response?.data?.detail || '更新失败' }
      }
    },

    checkAuth: async () => {
      const token = get().token
      if (!token) {
        set({ isAuthenticated: false, isChecking: false })
        return
      }
      set({ isChecking: true })
      try {
        const response = await api.get('/auth/me')
        set({ user: response.data, isAuthenticated: true, isChecking: false })
        saveAuth(token, response.data) // 更新用户信息
      } catch (error) {
        // token 过期或无效，清除登录态
        setAuthToken(null)
        clearAuth()
        set({ user: null, token: null, isAuthenticated: false, isChecking: false })
      }
    }
  })
)
