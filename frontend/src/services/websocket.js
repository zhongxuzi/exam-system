class WS {
  constructor() {
    this.ws = null
    this.listeners = new Map()
    this.reconnectTimer = null
  }

  connect(userId) {
    if (this.ws) this.ws.close()
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    this.ws = new WebSocket(`${protocol}//${window.location.hostname}:8100/ws/${userId}`)

    this.ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        const handlers = this.listeners.get(data.type) || []
        handlers.forEach(fn => fn(data))
      } catch {}
    }

    this.ws.onclose = () => {
      this.reconnectTimer = setTimeout(() => this.connect(userId), 5000)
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
  }
}

export const ws = new WS()
