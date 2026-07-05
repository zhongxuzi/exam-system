import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiUsers, FiShield, FiUserX, FiUserCheck, FiSearch } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'
import LoadingSpinner from '../components/LoadingSpinner'

const ROLE_LABEL = { admin: '管理员', teacher: '教师', student: '学生', developer: '开发者' }
const ROLE_COLOR = { admin: 'bg-red-100 text-red-700', teacher: 'bg-blue-100 text-blue-700', student: 'bg-green-100 text-green-700', developer: 'bg-purple-100 text-purple-700' }

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get('/auth/users')
      setUsers(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally { setLoading(false) }
  }

  const changeRole = async (userId, newRole) => {
    try {
      await api.put(`/auth/users/${userId}/role`, { role: newRole })
      toast.success('角色已更新')
      load()
    } catch (e) {}
  }

  const toggleStatus = async (userId) => {
    try {
      await api.put(`/auth/users/${userId}/status`)
      toast.success('状态已更新')
      load()
    } catch (e) {}
  }

  const filtered = users.filter(u => {
    if (search && !u.name?.includes(search) && !u.email?.includes(search)) return false
    if (roleFilter && u.role !== roleFilter) return false
    return true
  })

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">用户管理</h1>
      <div className="bg-white rounded-lg shadow p-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索用户名或邮箱..." className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg">
          <option value="">全部角色</option>
          <option value="admin">管理员</option>
          <option value="teacher">教师</option>
          <option value="student">学生</option>
          <option value="developer">开发者</option>
        </select>
      </div>

      {loading ? <LoadingSpinner /> : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">用户</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">邮箱</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">角色</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">班级</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">状态</th>
                <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(u => (
                <tr key={u.user_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">{u.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <select value={u.role} onChange={e => changeRole(u.user_id, e.target.value)}
                      className={`text-xs px-2 py-1 rounded ${ROLE_COLOR[u.role] || 'bg-gray-100'}`}>
                      <option value="student">学生</option>
                      <option value="teacher">教师</option>
                      <option value="admin">管理员</option>
                      <option value="developer">开发者</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">{u.class_name || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded ${u.is_active !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {u.is_active !== false ? '正常' : '已禁用'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleStatus(u.user_id)}
                      className={`text-xs px-3 py-1 rounded ${u.is_active !== false ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'}`}>
                      {u.is_active !== false ? '禁用' : '启用'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
