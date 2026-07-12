import { create } from 'zustand'
import api, { setAuthToken } from '../services/api'

export const useAuthStore = create(
  (set, get) => ({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    isChecking: false,

    login: async (email, password) => {
      set({ isLoading: true })
      try {
        const response = await api.post('/auth/login', { email, password })
        const { access_token, user } = response.data
        setAuthToken(access_token)  // 同步到 api 模块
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
        setAuthToken(access_token)  // 同步到 api 模块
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
      setAuthToken(null)  // 清除 api 模块中的 token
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
          setAuthToken(access_token)  // 同步到 api 模块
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
      } catch (error) {
        // 401 时由拦截器处理
        set({ user: null, token: null, isAuthenticated: false, isChecking: false })
        setAuthToken(null)
      }
    }
  })
)