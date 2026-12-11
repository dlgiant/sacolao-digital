import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { CartProvider } from '@/contexts/CartContext'
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Super Sacolão - Produtos Frescos na Sua Casa',
  description:
    'Compre frutas, verduras e legumes frescos online. Entrega rápida e produtos de qualidade direto na sua casa.',
  keywords:
    'sacolão, frutas, verduras, legumes, hortifruti, delivery, entrega, produtos frescos, orgânicos, feira online',
  authors: [{ name: 'Super Sacolão' }],
  creator: 'Super Sacolão',
  publisher: 'Super Sacolão',
  metadataBase: new URL('https://sacolao.digital'),
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
    languages: {
      'pt-BR': '/',
    },
  },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    url: 'https://sacolao-digital.vercel.app',
    siteName: 'Super Sacolão',
    title: 'Super Sacolão - Produtos Frescos na Sua Casa',
    description:
      'Compre frutas, verduras e legumes frescos online. Entrega rápida e produtos de qualidade direto na sua casa.',
    images: [
      {
        url: '/icons/icon-512x512.png',
        width: 512,
        height: 512,
        alt: 'Super Sacolão Logo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Super Sacolão - Produtos Frescos na Sua Casa',
    description:
      'Compre frutas, verduras e legumes frescos online. Entrega rápida e produtos de qualidade direto na sua casa.',
    images: ['/icons/icon-512x512.png'],
    creator: '@sacolaodigital',
  },
  applicationName: 'Super Sacolão',
  appleWebApp: {
    capable: true,
    title: 'Super Sacolão',
    statusBarStyle: 'default',
  },
  formatDetection: {
    telephone: true,
    date: true,
    address: true,
    email: true,
  },
  category: 'food',
  classification: 'E-commerce, Food Delivery',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#16a34a',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} antialiased bg-gray-50`}>
        <CartProvider>
          <ServiceWorkerRegistration />
          <Header />
          <main className="min-h-screen">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  )
}
