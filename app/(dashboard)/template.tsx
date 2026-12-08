import type { ReactNode } from 'react'
import PageTransition from '@/components/layout/PageTransition'

/**
 * Next.js remounts this template on segment navigation.
 * The layout (sidebar + mobile dock) stays mounted while pages fade in.
 */
export default function DashboardTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>
}
