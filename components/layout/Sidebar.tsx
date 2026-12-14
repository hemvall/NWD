'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { BarChart3, Footprints, House, Layers3, LogOut, Settings2, Wallet } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import NavPending from './NavPending'

const NAV = [
  { href: '/', label: 'Accueil', icon: House },
  { href: '/assets', label: 'Portefeuilles', icon: Layers3 },
  { href: '/analyses', label: 'Analyses', icon: BarChart3 },
  { href: '/sport', label: 'Sport', icon: Footprints },
  { href: '/settings', label: 'Paramètres', icon: Settings2 },
]

export default function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  async function signOut() {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }
  return (
    <aside className="hidden lg:flex flex-col w-[240px] shrink-0 sticky top-0 h-screen bg-[#0a0b0d] border-r border-white/[0.065] p-5">
      <Link href="/" className="flex items-center gap-3 px-2 py-4 mb-10">
        <Image src="/nwd-icon.png" width={44} height={44} alt="Logo NWD" className="rounded-[14px]" />
        <div><p className="font-black text-xl tracking-[-0.065em]">NWD<span className="text-emerald-400">.</span></p><p className="text-[10px] tracking-[0.12em] uppercase text-white/30">Finance personnelle</p></div>
      </Link>
      <p className="uppercase tracking-[0.2em] text-[10px] text-white/25 px-3 mb-4">Navigation</p>
      <nav className="space-y-1">
        {NAV.map(({ href, label, icon: Icon }) => {
          const selected = href === '/' ? pathname === '/' : pathname.startsWith(href)
          return <Link key={href} href={href} aria-current={selected ? 'page' : undefined}
            className={'relative flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-medium transition-colors ' + (selected ? 'bg-white text-black' : 'text-white/45 hover:text-white hover:bg-white/[0.055]')}>
            <Icon className="w-[19px] h-[19px]" />{label}<NavPending />
          </Link>
        })}
      </nav>
      <div className="mt-8 border-t border-white/[0.07] pt-5">
        <Link href="/liabilities" aria-current={pathname === '/liabilities' ? 'page' : undefined}
          className={'relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition-colors ' + (pathname === '/liabilities' ? 'bg-white text-black' : 'text-white/45 hover:text-white hover:bg-white/[0.055]')}>
          <Wallet className="w-[19px] h-[19px]" /> Dettes<NavPending />
        </Link>
      </div>
      <button type="button" onClick={signOut} className="mt-auto flex items-center gap-3 px-4 py-3 text-sm text-white/35 hover:text-white transition-colors text-left">
        <LogOut className="w-[18px] h-[18px]" /> Déconnexion
      </button>
    </aside>
  )
}
