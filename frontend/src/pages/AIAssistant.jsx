import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { FiSend, FiPlus, FiMessageSquare, FiUser, FiCpu } from 'react-icons/fi'
import api from '../services/api'
import toast from 'react-hot-toast'

export default function AIAssistant() {
  const [conversations, setConversations] = useState([])
  const [currentId, setCurrentId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [loadingConvs, setLoadingConvs] = useState(false)
  const [mode, setMode] = useState('chat') // chat | generate | diagnose
  const [relatedQuestions, setRelatedQuestions] = useState([])

  const scrollRef = useRef(null)

  useEffect(() => {
    loadConversations()
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, sending])

  const scrollToBottom = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }

  const loadConversations = async () => {
    setLoadingConvs(true)
    try {
      const res = await api.get('/ai/conversations')
      setConversations(Array.isArray(res.data) ? res.data : [])
    } catch (e) {} finally {
      setLoadingConvs(false)
    }
  }

  const loadConversation = async (cid) => {
    setCurrentId(cid)
    try {
      const res = await api.get(`/ai/conversations/${cid}`)
      const msgs = res.data?.messages || []
      setMessages(msgs)
    } catch (e) {}
  }

  const newConversation = () => {
    setCurrentId(null)
    setMessages([])
    setInput('')
    setRelatedQuestions([])
  }

  const send = async (e) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text || sending) return
    setSending(true)
    const userMsg = { role: 'user', content: text, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    try {
      let reply = ''
      if (mode === 'chat') {
        const res = await api.post('/ai/chat', {
          message: text,
          conversation_id: currentId || undefined
        })
        const data = res.data
        reply = data.reply
        setRelatedQuestions(data.related_questions || [])
        if (!currentId && data.conversation_id) {
          setCurrentId(data.conversation_id)
          loadConversations()
        }
      } else if (mode === 'generate') {
        const res = await api.post('/ai/generate-questions', {
          topic: text,
          count: 5,
          type: 'single_choice'
        })
        const questions = res.data?.questions || res.data || []
        if (Array.isArray(questions) && questions.length > 0) {
          reply = questions.map((q, i) =>
            `题目${i + 1}：${q.content || q.title || JSON.stringify(q)}${q.answer ? '\n答案：' + q.answer : ''}${q.analysis ? '\n解析：' + q.analysis : ''}`
          ).join('\n\n')
        } else {
          reply = typeof res.data === 'string' ? res.data : JSON.stringify(res.data)
        }
      } else if (mode === 'diagnose') {
        const res = await api.post('/ai/analyze-wrong-questions', {
          message: text
        })
        reply = res.data?.analysis || res.data?.reply || (typeof res.data === 'string' ? res.data : JSON.stringify(res.data))
      }
      setMessages(prev => [...prev, { role: 'assistant', content: reply, created_at: new Date().toISOString() }])
    } catch (e) {
      setMessages(prev => prev.slice(0, -1))
      toast.error('发送失败，请重试')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 h-[calc(100vh-8rem)]">
      <aside className="bg-white rounded-lg shadow p-3 md:col-span-1 flex flex-col overflow-hidden">
        <button
          onClick={newConversation}
          className="flex items-center justify-center gap-2 w-full py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 mb-3"
        >
          <FiPlus className="w-4 h-4" /> 新对话
        </button>
        <div className="text-xs text-gray-500 mb-2">历史对话</div>
        <div className="flex-1 overflow-y-auto space-y-1">
          {loadingConvs ? (
            <p className="text-sm text-gray-400">加载中...</p>
          ) : conversations.length === 0 ? (
            <p className="text-sm text-gray-400">暂无对话</p>
          ) : (
            conversations.map(c => (
              <button
                key={c.conversation_id}
                onClick={() => loadConversation(c.conversation_id)}
                className={`flex items-start gap-2 w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  currentId === c.conversation_id
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <FiMessageSquare className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="line-clamp-2 break-all">{c.last_message ? c.last_message.slice(0, 30) : '新对话'}</span>
              </button>
            ))
          )}
        </div>
      </aside>

      <section className="bg-white rounded-lg shadow md:col-span-3 flex flex-col overflow-hidden">
        <div className="border-b border-gray-100 p-4">
          <h2 className="font-semibold text-gray-900">AI 助手</h2>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && !sending && (
            <div className="text-center text-gray-400 py-16">
              <FiCpu className="w-12 h-12 mx-auto mb-2" />
              <p>开始与 AI 对话吧！</p>
            </div>
          )}
          {messages.map((m, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <FiCpu className="w-4 h-4 text-primary-600" />
                </div>
              )}
              <div className={`max-w-[75%] px-4 py-2 rounded-2xl whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-primary-600 text-white rounded-br-sm'
                  : 'bg-gray-100 text-gray-900 rounded-bl-sm'
              }`}>
                {m.content}
              </div>
              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                  <FiUser className="w-4 h-4 text-gray-600" />
                </div>
              )}
            </motion.div>
          ))}
          {sending && (
            <div className="flex gap-2 justify-start">
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                <FiCpu className="w-4 h-4 text-primary-600" />
              </div>
              <div className="px-4 py-2 rounded-2xl bg-gray-100 text-gray-500">
                AI 思考中...
              </div>
            </div>
          )}
        </div>

        {relatedQuestions.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100">
            <div className="flex items-center gap-2 mb-3">
              <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-medium text-gray-600">相关题目推荐</span>
            </div>
            <div className="grid gap-2">
              {relatedQuestions.map((q) => (
                <div
                  key={q.question_id}
                  className="flex items-center justify-between p-3 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg hover:from-indigo-100 hover:to-purple-100 transition-all cursor-pointer"
                  onClick={() => window.open(`/questions?q=${q.question_id}`, '_blank')}
                >
                  <div className="flex-1 min-w-0 mr-4">
                    <p className="text-sm text-gray-700 truncate">{q.content}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs px-1.5 py-0.5 bg-indigo-100 text-indigo-600 rounded">{q.type === 'single_choice' ? '单选' : q.type === 'multiple_choice' ? '多选' : q.type === 'fill_blank' ? '填空' : q.type === 'text' ? '问答' : '编程'}</span>
                      <span className={`text-xs px-1.5 py-0.5 rounded ${q.difficulty === 'easy' ? 'bg-green-100 text-green-600' : q.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-600' : 'bg-red-100 text-red-600'}`}>
                        {q.difficulty === 'easy' ? '简单' : q.difficulty === 'medium' ? '中等' : '困难'}
                      </span>
                    </div>
                  </div>
                  <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={send} className="border-t border-gray-100 p-3">
          <div className="flex gap-2 mb-3">
            <button type="button" onClick={() => setMode('chat')} className={`px-3 py-1 rounded-lg text-sm ${mode === 'chat' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>对话</button>
            <button type="button" onClick={() => setMode('generate')} className={`px-3 py-1 rounded-lg text-sm ${mode === 'generate' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>AI出题</button>
            <button type="button" onClick={() => setMode('diagnose')} className={`px-3 py-1 rounded-lg text-sm ${mode === 'diagnose' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}`}>错题诊断</button>
          </div>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'chat' ? '问我任何学习问题...' : mode === 'generate' ? '输入题目主题，如：Python基础...' : '输入错题知识点...'}
              disabled={sending}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none disabled:bg-gray-50"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 flex items-center gap-1"
            >
              <FiSend className="w-4 h-4" /> 发送
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
