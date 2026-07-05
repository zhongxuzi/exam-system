import { FiInbox } from 'react-icons/fi'

export default function EmptyState({ title = '暂无数据', description = '', icon: Icon = FiInbox }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-5">
        <Icon className="w-10 h-10 text-gray-300" />
      </div>
      <h3 className="text-lg font-semibold text-gray-600">{title}</h3>
      {description && <p className="text-sm text-gray-400 mt-1.5 max-w-sm">{description}</p>}
    </div>
  )
}
