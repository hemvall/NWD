import type { Metadata, Viewport } from 'next'
import { Geist } from 'next/font/google'
import { ThemeProvider } from 'next-themes'
import PwaRegistration from '@/components/pwa/PwaRegistration'
import './globals.css'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'NWD — Mon patrimoine',
  applicationName: 'NWD',
  description: 'Suivez votre patrimoine, votre épargne, vos actions et vos cryptomonnaies.',
  appleWebApp: { capable: true, title: 'NWD', statusBarStyle: 'black-translucent' },
  icons: { icon: '/nwd-icon.png', apple: '/apple-touch-icon.png' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#08090b',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={geist.className}>
        <ThemeProvider attribute="class" forcedTheme="dark" enableSystem={false}>
          <PwaRegistration />
          {children}
        </ThemeProvider>
      </body>
    </html>
  )
}
