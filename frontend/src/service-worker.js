const CACHE_NAME = 'exam-system-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/assets/icon-192x192.png',
  '/assets/icon-512x512.png',
];

// 安装 Service Worker
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// 激活 Service Worker，清理旧缓存
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// 请求拦截 - 网络优先，缓存降级
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // API 请求不走缓存
  if (request.url.includes('/api/') || request.url.includes('/ws/')) {
    event.respondWith(
      fetch(request).catch(() => caches.match('/offline.html'))
    );
    return;
  }

  // 其他请求使用缓存优先策略
  event.respondWith(
    caches.match(request)
      .then((cached) => {
        const networkResponse = fetch(request)
          .then((response) => {
            // 缓存成功的响应（更新缓存）
            if (response && response.status === 200) {
              const responseToCache = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, responseToCache);
              });
            }
            return response;
          })
          .catch(() => {
            // 网络失败，返回缓存或离线页面
            return cached || caches.match('/offline.html');
          });

        // 有缓存先返回缓存，同时更新缓存
        return cached || networkResponse;
      })
  );
});

// 处理消息（如刷新缓存）
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
