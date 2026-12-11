'use client'

import { useEffect } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('Service Worker registrado com sucesso:', registration.scope)

            // Verificar atualizações periodicamente
            setInterval(() => {
              registration.update()
            }, 60000) // Verificar a cada minuto

            // Notificar quando houver uma atualização disponível
            registration.addEventListener('updatefound', () => {
              const newWorker = registration.installing
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    // Nova versão disponível
                    if (confirm('Nova versão do app disponível! Deseja atualizar?')) {
                      window.location.reload()
                    }
                  }
                })
              }
            })
          })
          .catch((error) => {
            console.error('Erro ao registrar Service Worker:', error)
          })
      })

      // Verificar se o app está sendo executado como PWA
      if (window.matchMedia('(display-mode: standalone)').matches) {
        console.log('App rodando como PWA')
      }

      // Detectar quando o app é instalado
      window.addEventListener('appinstalled', () => {
        console.log('App instalado com sucesso!')
      })

      // Prompt de instalação
      let deferredPrompt: BeforeInstallPromptEvent | null = null
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault()
        deferredPrompt = e as BeforeInstallPromptEvent

        // Mostrar botão de instalação customizado (você pode criar um)
        // Por exemplo, após 30 segundos de uso
        setTimeout(() => {
          if (deferredPrompt) {
            const shouldInstall = confirm('Deseja instalar o Sacolão Digital no seu dispositivo?')
            if (shouldInstall) {
              deferredPrompt.prompt()
              deferredPrompt.userChoice.then((choiceResult) => {
                if (choiceResult.outcome === 'accepted') {
                  console.log('Usuário aceitou instalar o app')
                } else {
                  console.log('Usuário recusou instalar o app')
                }
                deferredPrompt = null
              })
            }
          }
        }, 30000) // 30 segundos
      })
    }
  }, [])

  return null
}
