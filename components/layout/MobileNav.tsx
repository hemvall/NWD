'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, Footprints, House, Layers3, Settings2 } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import NavPending from './NavPending'

const NAV = [
  { href: '/', label: 'Accueil', icon: House },
  { href: '/assets', label: 'Placements', icon: Layers3 },
  { href: '/analyses', label: 'Analyses', icon: BarChart3 },
  { href: '/sport', label: 'Sport', icon: Footprints },
  { href: '/settings', label: 'Réglages', icon: Settings2 },
]

export default function MobileNav() {
  const pathname = usePathname()
  const reducedMotion = useReducedMotion()
  return (
    <div className="lg:hidden fixed z-50 bottom-0 inset-x-0 pointer-events-none px-3 pb-[max(14px,env(safe-area-inset-bottom))]">
      <nav aria-label="Navigation principale" className="mobile-dock max-w-[500px] mx-auto flex items-center p-1.5 gap-1 pointer-events-auto">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return <Link key={href} href={href} aria-label={label} aria-current={active ? 'page' : undefined}
            className={'relative flex items-center justify-center gap-2 rounded-full min-w-0 min-h-[50px] px-1.5 flex-1 text-[12px] font-semibold transition-colors ' + (active ? 'text-black' : 'text-white/45 hover:text-white')}>
            {active && <motion.span layoutId="active-dock" transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 }}
              className="absolute inset-0 rounded-full bg-white" />}
            <Icon className="w-[20px] h-[20px] shrink-0 relative z-10" strokeWidth={active ? 2.7 : 2} />
            {active && <span className="relative z-10 hidden min-[390px]:inline truncate">{label}</span>}
            <NavPending />
          </Link>
        })}
      </nav>
    </div>
  )
}
