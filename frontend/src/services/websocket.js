class WS {
  constructor() {
    this.ws = null
    this.listeners = new Map()
    this.reconnectTimer = null
    this.userId = null
    this.token = null
  }

  connect(userId, token) {
    if (this.ws) this.ws.close()
    this.userId = userId
    this.token = token
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    this.ws = new WebSocket(`${protocol}//${window.location.hostname}:8100/ws/${userId}?token=${token}`)

    this.ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        const handlers = this.listeners.get(data.type) || []
        handlers.forEach(fn => fn(data))
      } catch {}
    }

    this.ws.onclose = () => {
      if (!this.token) return
      this.reconnectTimer = setTimeout(() => {
        if (this.token) this.connect(this.userId, this.token)
      }, 5000)
    }

    // 心跳
    this.heartbeat = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) this.ws.send('ping')
    }, 30000)
  }

  on(type, callback) {
    if (!this.listeners.has(type)) this.listeners.set(type, [])
    this.listeners.get(type).push(callback)
    return () => {
      const arr = this.listeners.get(type)
      this.listeners.set(type, arr.filter(fn => fn !== callback))
    }
  }

  disconnect() {
    clearInterval(this.heartbeat)
    clearTimeout(this.reconnectTimer)
    this.ws?.close()
    this.ws = null
    this.userId = null
    this.token = null
  }
}

export const ws = new WS()
