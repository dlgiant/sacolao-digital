const CACHE_VERSION = 'v2'
const CACHE_NAMES = {
  STATIC: `sacolao-static-${CACHE_VERSION}`,
  IMAGES: `sacolao-images-${CACHE_VERSION}`,
  API: `sacolao-api-${CACHE_VERSION}`,
  PRODUCTS: `sacolao-products-${CACHE_VERSION}`,
}

const BRAZILIAN_CDN_DOMAINS = [
  'cdn.sacolao.digital',
  'images.sacolao.digital',
  'cloudinary.com',
  'imgix.net',
]

const DB_NAME = 'SacolaoDigitalDB'
const DB_VERSION = 1
const PRODUCTS_STORE = 'products'
const PRICES_STORE = 'prices'

const urlsToCache = [
  '/',
  '/produtos',
  '/ofertas',
  '/carrinho',
  '/conta',
  '/offline',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
]

let db

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      db = request.result
      resolve(db)
    }

    request.onupgradeneeded = (event) => {
      db = event.target.result

      if (!db.objectStoreNames.contains(PRODUCTS_STORE)) {
        const productsStore = db.createObjectStore(PRODUCTS_STORE, { keyPath: 'id' })
        productsStore.createIndex('category', 'category', { unique: false })
        productsStore.createIndex('updated', 'updated', { unique: false })
      }

      if (!db.objectStoreNames.contains(PRICES_STORE)) {
        const pricesStore = db.createObjectStore(PRICES_STORE, { keyPath: 'productId' })
        pricesStore.createIndex('timestamp', 'timestamp', { unique: false })
      }
    }
  })
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(CACHE_NAMES.STATIC).then((cache) => {
        console.log('[SW] Armazenando recursos estáticos em cache')
        return cache.addAll(urlsToCache)
      }),
      openDB().then(() => {
        console.log('[SW] Banco de dados local inicializado')
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('lastSyncTime', new Date().toISOString())
        }
      }),
    ])
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (!Object.values(CACHE_NAMES).includes(cacheName)) {
              console.log('[SW] Removing old cache:', cacheName)
              return caches.delete(cacheName)
            }
          })
        )
      }),
      openDB(),
    ])
  )
  self.clients.claim()
})

function isImageRequest(url) {
  const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.ico']
  const urlPath = url.pathname.toLowerCase()
  return (
    imageExtensions.some((ext) => urlPath.endsWith(ext)) ||
    url.pathname.includes('/images/') ||
    url.pathname.includes('/img/') ||
    BRAZILIAN_CDN_DOMAINS.some((domain) => url.hostname.includes(domain))
  )
}

function isPriceRequest(url) {
  return (
    url.pathname.includes('/api/prices') ||
    url.pathname.includes('/api/products/price') ||
    url.pathname.includes('/api/checkout')
  )
}

function isProductCatalogRequest(url) {
  return (
    url.pathname.includes('/api/products') &&
    !url.pathname.includes('/price') &&
    !url.pathname.includes('/stock')
  )
}

async function cacheFirstStrategy(request) {
  const cachedResponse = await caches.match(request)
  if (cachedResponse) {
    console.log('[SW] Imagem encontrada no cache:', request.url)
    return cachedResponse
  }

  try {
    const networkResponse = await fetch(request)
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAMES.IMAGES)
      cache.put(request, networkResponse.clone())
      console.log('[SW] Nova imagem armazenada:', request.url)
    }
    return networkResponse
  } catch (error) {
    console.error('[SW] Falha ao buscar imagem:', error)
    return new Response('', { status: 404 })
  }
}

async function networkFirstStrategy(request) {
  try {
    const networkResponse = await fetch(request, {
      cache: 'no-cache',
      headers: {
        'Cache-Control': 'no-cache',
        Pragma: 'no-cache',
      },
    })

    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAMES.API)
      await cache.put(request, networkResponse.clone())

      if (db) {
        const data = await networkResponse.clone().json()
        const tx = db.transaction([PRICES_STORE], 'readwrite')
        const store = tx.objectStore(PRICES_STORE)

        if (Array.isArray(data)) {
          data.forEach((item) => {
            if (item.id && item.price !== undefined) {
              store.put({
                productId: item.id,
                price: item.price,
                timestamp: Date.now(),
              })
            }
          })
        } else if (data.price !== undefined) {
          const productId = request.url.split('/').pop()
          store.put({
            productId,
            price: data.price,
            timestamp: Date.now(),
          })
        }
      }

      console.log('[SW] Preços atualizados da rede')
    }
    return networkResponse
  } catch (error) {
    console.log('[SW] Rede indisponível para preços, usando cache:', error)

    const cachedResponse = await caches.match(request)
    if (cachedResponse) {
      const cacheAge = Date.now() - new Date(cachedResponse.headers.get('date')).getTime()
      const maxAge = 60 * 60 * 1000

      if (cacheAge < maxAge) {
        return cachedResponse
      }
    }

    if (db) {
      const productId = request.url.split('/').pop()
      const tx = db.transaction([PRICES_STORE], 'readonly')
      const store = tx.objectStore(PRICES_STORE)
      const priceData = await store.get(productId)

      if (priceData) {
        return new Response(
          JSON.stringify({
            price: priceData.price,
            offline: true,
            lastUpdated: priceData.timestamp,
          }),
          {
            headers: { 'Content-Type': 'application/json' },
          }
        )
      }
    }

    return new Response(
      JSON.stringify({
        error: 'Sem conexão - Preço indisponível no momento',
        offline: true,
        message: 'Por favor, verifique sua conexão ou entre em contato via WhatsApp',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }
}

async function staleWhileRevalidateStrategy(request) {
  const cache = await caches.open(CACHE_NAMES.PRODUCTS)
  const cachedResponse = await cache.match(request)

  const fetchPromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse.ok) {
        cache.put(request, networkResponse.clone())

        if (db) {
          try {
            const products = await networkResponse.clone().json()
            const tx = db.transaction([PRODUCTS_STORE], 'readwrite')
            const store = tx.objectStore(PRODUCTS_STORE)

            if (Array.isArray(products)) {
              for (const product of products) {
                product.updated = Date.now()
                await store.put(product)
              }
            }
            console.log('[SW] Catálogo de produtos sincronizado')
          } catch (error) {
            console.error('[SW] Failed to sync products to IndexedDB:', error)
          }
        }
      }
      return networkResponse
    })
    .catch(async (error) => {
      console.error('[SW] Falha ao buscar catálogo de produtos:', error)

      if (!cachedResponse && db) {
        const tx = db.transaction([PRODUCTS_STORE], 'readonly')
        const store = tx.objectStore(PRODUCTS_STORE)
        const products = await store.getAll()

        if (products.length > 0) {
          return new Response(JSON.stringify(products), {
            headers: {
              'Content-Type': 'application/json',
              'X-From-IndexedDB': 'true',
            },
          })
        }
      }

      return (
        cachedResponse ||
        new Response(
          JSON.stringify({
            error: 'Catálogo temporariamente indisponível',
            offline: true,
            message: 'Você pode fazer seu pedido via WhatsApp: (11) 99999-9999',
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          }
        )
      )
    })

  return cachedResponse || fetchPromise
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return
  }

  const url = new URL(event.request.url)

  if (
    url.origin !== location.origin &&
    !BRAZILIAN_CDN_DOMAINS.some((domain) => url.hostname.includes(domain))
  ) {
    return
  }

  if (isImageRequest(url)) {
    event.respondWith(cacheFirstStrategy(event.request))
  } else if (isPriceRequest(url)) {
    event.respondWith(networkFirstStrategy(event.request))
  } else if (isProductCatalogRequest(url)) {
    event.respondWith(staleWhileRevalidateStrategy(event.request))
  } else if (url.pathname.includes('/api/')) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          if (response.ok) {
            const responseToCache = response.clone()
            caches.open(CACHE_NAMES.API).then((cache) => {
              cache.put(event.request, responseToCache)
            })
          }
          return response
        })
        .catch(async () => {
          const cachedResponse = await caches.match(event.request)
          return (
            cachedResponse ||
            new Response(
              JSON.stringify({
                error: 'Serviço temporariamente indisponível',
                offline: true,
                message: 'Estamos offline no momento. Use o WhatsApp para pedidos urgentes.',
              }),
              {
                status: 503,
                headers: { 'Content-Type': 'application/json' },
              }
            )
          )
        })
    )
  } else {
    event.respondWith(
      caches.match(event.request).then((response) => {
        if (response) {
          return response
        }

        return fetch(event.request)
          .then((response) => {
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response
            }

            const responseToCache = response.clone()
            caches.open(CACHE_NAMES.STATIC).then((cache) => {
              cache.put(event.request, responseToCache)
            })

            return response
          })
          .catch(() => {
            if (event.request.destination === 'document') {
              return caches.match('/offline')
            }
            return new Response('', { status: 404 })
          })
      })
    )
  }
})

self.addEventListener('push', (event) => {
  const options = {
    body: event.data
      ? event.data.text()
      : '🎉 Promoção especial! Frutas e verduras fresquinhas com até 30% de desconto. Aproveite!',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    tag: 'sacolao-notification',
    requireInteraction: false,
    data: event.data ? event.data.json() : {},
    actions: [
      {
        action: 'view',
        title: 'Ver Ofertas',
        icon: '/icons/shortcut-ofertas.png',
      },
      {
        action: 'close',
        title: 'Fechar',
      },
    ],
  }

  event.waitUntil(self.registration.showNotification('Super Sacolão', options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  if (event.action === 'view') {
    event.waitUntil(clients.openWindow('/ofertas'))
  } else if (event.notification.data && event.notification.data.url) {
    event.waitUntil(clients.openWindow(event.notification.data.url))
  } else {
    event.waitUntil(clients.openWindow('/'))
  }
})

self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-cart') {
    event.waitUntil(syncCart())
  } else if (event.tag === 'sync-products') {
    event.waitUntil(syncProducts())
  }
})

async function syncCart() {
  console.log('[SW] Sincronizando carrinho com servidor...')

  try {
    const cache = await caches.open(CACHE_NAMES.API)
    const requests = await cache.keys()
    const cartRequests = requests.filter((req) => req.url.includes('/api/cart'))

    for (const request of cartRequests) {
      try {
        await fetch(request)
        await cache.delete(request)
      } catch (error) {
        console.error('[SW] Falha ao sincronizar item do carrinho:', error)
      }
    }
  } catch (error) {
    console.error('[SW] Falha na sincronização do carrinho:', error)
  }
}

async function syncProducts() {
  console.log('[SW] Sincronizando catálogo de produtos...')

  try {
    const response = await fetch('/api/products')
    if (response.ok) {
      const products = await response.json()

      if (db) {
        const tx = db.transaction([PRODUCTS_STORE], 'readwrite')
        const store = tx.objectStore(PRODUCTS_STORE)

        for (const product of products) {
          product.updated = Date.now()
          await store.put(product)
        }

        console.log('[SW] Catálogo de produtos sincronizado com sucesso')
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem('lastSyncTime', new Date().toISOString())
        }
      }
    }
  } catch (error) {
    console.error('[SW] Falha na sincronização de produtos:', error)
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }

  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            return caches.delete(cacheName)
          })
        )
      })
    )
  }

  if (event.data && event.data.type === 'CACHE_PRODUCTS') {
    event.waitUntil(syncProducts())
  }
})
