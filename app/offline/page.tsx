'use client'

import {
  WifiOff,
  RefreshCw,
  Home,
  ShoppingCart,
  MessageCircle,
  Clock,
  TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'

interface CachedProduct {
  id: string
  name: string
  price: number
  emoji?: string
  category?: string
}

interface Recipe {
  name: string
  emoji: string
  ingredients: string[]
}

const OFFLINE_RECIPES: Recipe[] = [
  {
    name: 'Salada Tropical',
    emoji: '🥗',
    ingredients: ['Alface', 'Manga', 'Abacaxi', 'Hortelã'],
  },
  {
    name: 'Suco Verde Detox',
    emoji: '🥤',
    ingredients: ['Couve', 'Limão', 'Gengibre', 'Maçã'],
  },
  {
    name: 'Farofa de Legumes',
    emoji: '🍛',
    ingredients: ['Cenoura', 'Vagem', 'Milho', 'Cheiro-verde'],
  },
  {
    name: 'Vitamina de Frutas',
    emoji: '🥛',
    ingredients: ['Banana', 'Mamão', 'Leite', 'Aveia'],
  },
]

const SEASONAL_PRODUCTS = {
  verao: ['🍉 Melancia', '🥭 Manga', '🍇 Uva', '🥥 Coco'],
  outono: ['🍊 Tangerina', '🥑 Abacate', '🍋 Limão', '🥝 Kiwi'],
  inverno: ['🍓 Morango', '🥦 Brócolis', '🥬 Couve', '🥕 Cenoura'],
  primavera: ['🍑 Pêssego', '🍒 Cereja', '🌽 Milho Verde', '🥒 Pepino'],
}

export default function OfflinePage() {
  const [isOnline, setIsOnline] = useState(false)
  const [cachedProducts, setCachedProducts] = useState<CachedProduct[]>([])
  const [currentSeason, setCurrentSeason] = useState<keyof typeof SEASONAL_PRODUCTS>('verao')
  const [lastSync, setLastSync] = useState<string>('')
  const router = useRouter()

  useEffect(() => {
    const checkOnlineStatus = () => {
      setIsOnline(navigator.onLine)
    }

    checkOnlineStatus()

    window.addEventListener('online', checkOnlineStatus)
    window.addEventListener('offline', checkOnlineStatus)

    const month = new Date().getMonth()
    if (month >= 0 && month <= 2) setCurrentSeason('verao')
    else if (month >= 3 && month <= 5) setCurrentSeason('outono')
    else if (month >= 6 && month <= 8) setCurrentSeason('inverno')
    else setCurrentSeason('primavera')

    const lastSyncTime = localStorage.getItem('lastSyncTime')
    if (lastSyncTime) {
      const date = new Date(lastSyncTime)
      setLastSync(
        date.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        })
      )
    }

    const loadCachedProducts = async () => {
      if ('caches' in window) {
        try {
          const cache = await caches.open('sacolao-products-v2')
          const requests = await cache.keys()
          const productRequests = requests.filter((req) => req.url.includes('/api/products'))

          if (productRequests.length > 0) {
            const response = await cache.match(productRequests[0])
            if (response) {
              const data = await response.json()
              setCachedProducts(Array.isArray(data) ? data.slice(0, 8) : [])
            }
          }
        } catch (error) {
          console.error('Erro ao carregar produtos em cache:', error)
        }
      }

      const indexedDBProducts = await loadFromIndexedDB()
      if (indexedDBProducts.length > 0) {
        setCachedProducts((prev) => (prev.length === 0 ? indexedDBProducts : prev))
      }
    }

    loadCachedProducts()

    return () => {
      window.removeEventListener('online', checkOnlineStatus)
      window.removeEventListener('offline', checkOnlineStatus)
    }
  }, [])

  const loadFromIndexedDB = async (): Promise<CachedProduct[]> => {
    try {
      const request = indexedDB.open('SacolaoDigitalDB', 1)
      return new Promise((resolve) => {
        request.onsuccess = () => {
          const db = request.result
          if (db.objectStoreNames.contains('products')) {
            const tx = db.transaction(['products'], 'readonly')
            const store = tx.objectStore('products')
            const getAllRequest = store.getAll()
            getAllRequest.onsuccess = () => {
              resolve(getAllRequest.result.slice(0, 8))
            }
            getAllRequest.onerror = () => resolve([])
          } else {
            resolve([])
          }
        }
        request.onerror = () => resolve([])
      })
    } catch {
      return []
    }
  }

  const openWhatsApp = () => {
    const phone = '5511999999999'
    const message = encodeURIComponent(
      'Olá! Estou sem conexão no app mas gostaria de fazer um pedido.'
    )
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank')
  }

  useEffect(() => {
    if (isOnline) {
      window.location.href = '/'
      // return null
    }
  }, [isOnline])
  // if (isOnline) {
  //   window.location.href = '/'
  //   return null
  // }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-orange-100 rounded-full mb-4">
            <WifiOff className="h-10 w-10 text-orange-600" />
          </div>

          <h1 className="text-3xl font-bold text-gray-900 mb-2">Ops! Você está sem conexão</h1>

          <p className="text-gray-600 mb-2">
            Mas não se preocupe, você ainda pode navegar pelos produtos salvos
          </p>

          {lastSync && (
            <p className="text-sm text-gray-500 flex items-center justify-center gap-1">
              <Clock className="h-4 w-4" />
              Última sincronização: {lastSync}
            </p>
          )}
        </div>

        {cachedProducts.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ShoppingCart className="h-5 w-5 text-green-600" />
              Produtos Disponíveis Offline
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {cachedProducts.map((product) => (
                <div
                  key={product.id}
                  className="bg-gray-50 p-3 rounded-lg hover:shadow-md transition-shadow"
                >
                  <div className="text-2xl mb-1 text-center">{product.emoji || '🥦'}</div>
                  <h3 className="font-medium text-gray-900 text-sm text-center">{product.name}</h3>
                  <p className="text-green-600 font-bold text-sm text-center mt-1">
                    R$ {product.price?.toFixed(2).replace('.', ',') || '---'}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-3 text-center">
              💡 Preços da última visita - confirme ao voltar online
            </p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              Produtos da Temporada
            </h2>
            <div className="space-y-2">
              {SEASONAL_PRODUCTS[currentSeason].map((product, index) => (
                <div key={index} className="flex items-center gap-2 text-gray-700">
                  <span className="text-lg">{product}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-3">
              🌱 Produtos frescos e com melhor preço nesta época
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">📖 Receitas Rápidas</h2>
            <div className="space-y-3">
              {OFFLINE_RECIPES.slice(0, 2).map((recipe, index) => (
                <div key={index} className="border-l-4 border-green-500 pl-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{recipe.emoji}</span>
                    <h3 className="font-semibold text-gray-800">{recipe.name}</h3>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{recipe.ingredients.join(' • ')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <button
            onClick={() => router.push('/')}
            className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors shadow-md"
          >
            <RefreshCw className="h-5 w-5" />
            Tentar Conectar Novamente
          </button>

          <button
            onClick={openWhatsApp}
            className="w-full flex items-center justify-center gap-2 bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 transition-colors"
          >
            <MessageCircle className="h-5 w-5" />
            Fazer Pedido via WhatsApp
          </button>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/carrinho"
              className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <ShoppingCart className="h-5 w-5" />
              Meu Carrinho
            </Link>

            <Link
              href="/"
              className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Home className="h-5 w-5" />
              Página Inicial
            </Link>
          </div>
        </div>

        <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
          <h3 className="font-bold text-blue-900 mb-3 text-sm">
            💡 Dicas para Economizar no Sacolão
          </h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-blue-800">
            <div className="space-y-2">
              <p className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>Compre frutas e legumes da estação - são mais baratos e saborosos</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>Aproveite as promoções de terça e quinta-feira</span>
              </p>
            </div>
            <div className="space-y-2">
              <p className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>Monte sua feira semanal para economizar no frete</span>
              </p>
              <p className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>Use o PIX e ganhe 5% de desconto</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-500 mb-2">
            📱 Baixe nosso app para uma melhor experiência offline
          </p>
          <p className="text-xs text-gray-400">
            Super Sacolão © 2024 - Qualidade e economia para sua família
          </p>
        </div>
      </div>
    </div>
  )
}
