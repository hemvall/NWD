'use client'

import Link from 'next/link'
import { Settings2 } from 'lucide-react'

interface HeaderProps { title: string }

export default function Header({ title }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#08090b]/85 backdrop-blur-2xl">
      <div className="max-w-6xl mx-auto h-[68px] px-4 sm:px-7 lg:px-10 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="NWD, accueil">
          <span className="w-8 h-8 rounded-xl bg-white text-black flex items-center justify-center font-black tracking-[-0.1em] text-[16px]">N</span>
          <span className="text-[17px] font-black tracking-[-0.06em]">NWD<span className="text-emerald-400">.</span></span>
        </Link>
        <span className="text-xs text-white/35 font-medium sm:text-sm truncate">{title}</span>
        <Link href="/settings" aria-label="Ouvrir les paramètres" className="w-9 h-9 rounded-full border border-white/10 bg-white/[0.045] hover:bg-white/10 transition-colors flex items-center justify-center shrink-0">
          <Settings2 className="w-[17px] h-[17px] text-white/70" />
        </Link>
      </div>
    </header>
  )
}
