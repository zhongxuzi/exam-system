import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import api from '../services/api'

export const useAuthStore = create(
  persist(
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
          set({
            user,
            token: access_token,
            isAuthenticated: true,
            isLoading: false,
            tokenTime: Date.now()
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
          set({
            user,
            token: access_token,
            isAuthenticated: true,
            isLoading: false,
            tokenTime: Date.now()
          })
          return { success: true }
        } catch (error) {
          set({ isLoading: false })
          return { success: false, error: error.response?.data?.detail || '注册失败' }
        }
      },

      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false
        })
      },

      // 刷新 token
      refreshToken: async () => {
        try {
          const response = await api.post('/auth/refresh')
          const { access_token } = response.data
          set({ token: access_token, tokenTime: Date.now() })
        } catch (error) {
          // 刷新失败，静默处理
        }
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
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ token: state.token, user: state.user, tokenTime: state.tokenTime })
    }
  )
)
