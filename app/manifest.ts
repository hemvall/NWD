import type { MetadataRoute } from 'next'

// Standalone display keeps NWD inside its own Home Screen window on iOS/Android.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'NWD — Finances & Sport',
    short_name: 'NWD',
    description: 'Suivez votre patrimoine, votre épargne et votre préparation sportive.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#08090b',
    theme_color: '#08090b',
    lang: 'fr',
    icons: [
      { src: '/pwa-icons/192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
  }
}
