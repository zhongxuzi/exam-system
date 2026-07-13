// 打开/获取数据库
function getDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('exam_offline', 1)
    request.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('favorites'))
        db.createObjectStore('favorites', { keyPath: 'favorite_id' })
      if (!db.objectStoreNames.contains('wrong_questions'))
        db.createObjectStore('wrong_questions', { keyPath: 'wrong_question_id' })
      if (!db.objectStoreNames.contains('pending_actions'))
        db.createObjectStore('pending_actions', { keyPath: 'id', autoIncrement: true })
    }
    request.onsuccess = (e) => resolve(e.target.result)
    request.onerror = (e) => reject(e.target.error)
  })
}

// 缓存收藏列表
export async function cacheFavorites(items) {
  const db = await getDB()
  const tx = db.transaction('favorites', 'readwrite')
  // 先清空再写入
  await new Promise((resolve, reject) => {
    const clearReq = tx.objectStore('favorites').clear()
    clearReq.onsuccess = () => resolve()
    clearReq.onerror = () => reject()
  })
  items.forEach(item => tx.objectStore('favorites').put(item))
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject()
  })
}

// 获取缓存的收藏
export async function getCachedFavorites() {
  const db = await getDB()
  const tx = db.transaction('favorites', 'readonly')
  return new Promise((resolve, reject) => {
    const req = tx.objectStore('favorites').getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject()
  })
}

// 缓存错题列表
export async function cacheWrongQuestions(items) {
  const db = await getDB()
  const tx = db.transaction('wrong_questions', 'readwrite')
  await new Promise((resolve, reject) => {
    const clearReq = tx.objectStore('wrong_questions').clear()
    clearReq.onsuccess = () => resolve()
    clearReq.onerror = () => reject()
  })
  items.forEach(item => tx.objectStore('wrong_questions').put(item))
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject()
  })
}

// 获取缓存的错题
export async function getCachedWrongQuestions() {
  const db = await getDB()
  const tx = db.transaction('wrong_questions', 'readonly')
  return new Promise((resolve, reject) => {
    const req = tx.objectStore('wrong_questions').getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject()
  })
}

// 添加待同步操作（离线时记录的操作）
export async function addPendingAction(action) {
  const db = await getDB()
  const tx = db.transaction('pending_actions', 'readwrite')
  return new Promise((resolve, reject) => {
    const req = tx.objectStore('pending_actions').add({
      ...action,
      created_at: new Date().toISOString()
    })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject()
  })
}

// 获取所有待同步操作
export async function getPendingActions() {
  const db = await getDB()
  const tx = db.transaction('pending_actions', 'readonly')
  return new Promise((resolve, reject) => {
    const req = tx.objectStore('pending_actions').getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject()
  })
}

// 删除已同步的操作
export async function removePendingAction(id) {
  const db = await getDB()
  const tx = db.transaction('pending_actions', 'readwrite')
  return new Promise((resolve, reject) => {
    const req = tx.objectStore('pending_actions').delete(id)
    req.onsuccess = () => resolve()
    req.onerror = () => reject()
  })
}

// 检查是否在线
export function isOnline() {
  return navigator.onLine
}

// 监听在线/离线事件
export function onOnlineStatusChange(callback) {
  window.addEventListener('online', () => callback(true))
  window.addEventListener('offline', () => callback(false))
  return () => {
    window.removeEventListener('online', () => callback(true))
    window.removeEventListener('offline', () => callback(false))
  }
}