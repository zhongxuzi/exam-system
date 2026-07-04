/**
 * 前端与后端契约的枚举定义
 */

// 题目类型（与后端 Question.type 枚举一致）
export const QUESTION_TYPES = {
  single_choice: '单选题',
  multiple_choice: '多选题',
  text: '主观题',
  code: '编程题',
}

// 难度
export const DIFFICULTY_LABELS = {
  easy: '简单',
  medium: '中等',
  hard: '困难',
}

export const DIFFICULTY_COLORS = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  hard: 'bg-red-100 text-red-700',
}

// 考试状态
export const EXAM_STATUS_LABELS = {
  draft: '草稿',
  published: '已发布',
  archived: '已归档',
}

export const EXAM_STATUS_COLORS = {
  draft: 'bg-gray-100 text-gray-700',
  published: 'bg-green-100 text-green-700',
  archived: 'bg-gray-100 text-gray-500',
}

// 用户角色
export const ROLE_LABELS = {
  admin: '管理员',
  teacher: '教师',
  student: '学生',
  developer: '开发者',
}
