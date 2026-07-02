import { useState, useRef, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FiSend, FiCpu, FiUser, FiLoader } from 'react-icons/fi'

const mockResponses = {
  '什么是闭包': '闭包（Closure）是 JavaScript 中的一个重要概念。简单来说，闭包是指一个函数能够记住并访问它的词法作用域，即使这个函数在其词法作用域之外执行。\n\n举个例子：\n```javascript\nfunction outer() {\n  let count = 0;\n  return function inner() {\n    count++;\n    return count;\n  };\n}\n\nconst counter = outer();\nconsole.log(counter()); // 1\nconsole.log(counter()); // 2\n```\n\n在这个例子中，`inner` 函数就是一个闭包，它能够访问 `outer` 函数中的 `count` 变量，即使 `outer` 函数已经执行完毕。',
  '如何学好编程': '学好编程需要以下几点：\n\n1. **多动手实践**：编程是一门实践性很强的技能，光看书是不够的，要多写代码。\n\n2. **理解基础概念**：数据结构、算法、设计模式等基础知识很重要。\n\n3. **做项目**：通过实际项目来巩固所学知识。\n\n4. **阅读优秀代码**：学习别人的代码可以提高自己的编程水平。\n\n5. **持续学习**：技术更新很快，要保持学习的习惯。\n\n6. **解决问题**：遇到问题时，学会搜索、调试和解决问题。',
  'default': '这是一个很好的问题！让我来为你解答。\n\n作为 AI 学习助手，我可以帮你：\n1. 解答学习问题\n2. 解释概念和原理\n3. 提供学习建议\n4. 推荐学习资源\n\n请问你还有其他问题吗？'
}

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'assistant',
      content: '你好！我是 AI 学习助手，有什么学习上的问题可以问我。',
      timestamp: new Date().toLocaleTimeString()
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || isLoading) return

    const userMessage = {
      id: Date.now(),
      role: 'user',
      content: input,
      timestamp: new Date().toLocaleTimeString()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    // 模拟 AI 响应
    setTimeout(() => {
      let response = mockResponses.default
      if (input.includes('闭包')) {
        response = mockResponses['什么是闭包']
      } else if (input.includes('学好编程') || input.includes('如何学习')) {
        response = mockResponses['如何学好编程']
      }

      const assistantMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        content: response,
        timestamp: new Date().toLocaleTimeString()
      }

      setMessages(prev => [...prev, assistantMessage])
      setIsLoading(false)
    }, 1500)
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-200px)] flex flex-col">
      <h1 className="text-2xl font-bold text-gray-900 mb-4">AI 学习助手</h1>

      {/* 消息区域 */}
      <div className="flex-1 bg-white rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiCpu className="w-4 h-4 text-primary-600" />
                </div>
              )}
              <div className={`max-w-[70%] ${message.role === 'user' ? 'order-1' : ''}`}>
                <div className={`px-4 py-3 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}>
                  <div className="whitespace-pre-wrap">{message.content}</div>
                </div>
                <div className={`text-xs text-gray-500 mt-1 ${message.role === 'user' ? 'text-right' : ''}`}>
                  {message.timestamp}
                </div>
              </div>
              {message.role === 'user' && (
                <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0 order-2">
                  <FiUser className="w-4 h-4 text-white" />
                </div>
              )}
            </motion.div>
          ))}
          {isLoading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                <FiCpu className="w-4 h-4 text-primary-600" />
              </div>
              <div className="bg-gray-100 px-4 py-3 rounded-2xl">
                <div className="flex items-center gap-2">
                  <FiLoader className="w-4 h-4 animate-spin text-gray-500" />
                  <span className="text-gray-500">思考中...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 输入区域 */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="输入你的问题..."
              rows={1}
              className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="px-6 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FiSend className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}