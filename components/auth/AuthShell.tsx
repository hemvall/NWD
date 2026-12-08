import Image from 'next/image'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowUpRight, ChartNoAxesCombined, LockKeyhole, Sparkles } from 'lucide-react'

export default function AuthShell({ children, isSignup = false }: { children: ReactNode; isSignup?: boolean }) {
  return (
    <main className="relative min-h-screen min-h-[100dvh] flex items-center justify-center bg-[#08090b] text-white px-4 py-9 sm:px-7 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{ background:'radial-gradient(ellipse at 82% 17%, rgba(35,210,131,.095), transparent 37%), radial-gradient(ellipse at 12% 89%, rgba(87,75,142,.15), transparent 43%)' }}/>
      <div className="chart-dot-field absolute right-0 top-[16%] w-[56%] h-[54%] opacity-20 pointer-events-none" />
      <div className="relative z-10 w-full max-w-[980px] grid lg:grid-cols-[1fr_0.92fr] overflow-hidden rounded-[32px] border border-white/[0.12] shadow-[0_35px_110px_rgba(0,0,0,0.65)] bg-[#111215]">
        <aside className="hidden lg:flex flex-col justify-between p-11 relative min-h-[615px] overflow-hidden border-r border-white/[0.09]">
          <div className="absolute inset-0 pointer-events-none" style={{ background:'radial-gradient(ellipse at 80% 75%, rgba(37,194,128,.15), transparent 48%),linear-gradient(130deg,#17191c,#0a0c0d 75%)' }}/>
          <div className="relative z-10 flex items-center gap-3">
            <Image src="/nwd-icon.png" alt="Logo NWD" width={52} height={52} className="rounded-2xl shadow-lg"/>
            <span className="text-xl font-black tracking-[-0.06em]">NWD<span className="text-emerald-400">.</span></span>
          </div>
          <div className="relative z-10">
            <p className="uppercase tracking-[0.22em] text-xs text-emerald-300 mb-5">Clarté financière</p>
            <h2 className="text-[clamp(2.4rem,4vw,3.8rem)] leading-[1.05] tracking-[-0.07em] font-semibold max-w-sm">
              Votre patrimoine.<br/>Votre trajectoire<span className="text-emerald-400">.</span>
            </h2>
            <p className="text-sm text-white/45 leading-relaxed max-w-sm mt-6">Suivez vos placements, explorez vos scénarios et voyez vos prochains objectifs prendre forme.</p>
            <div className="flex items-center gap-3 mt-9">
              <div className="w-11 h-11 flex items-center justify-center rounded-2xl bg-emerald-400/10 border border-emerald-300/15"><ChartNoAxesCombined className="h-5 w-5 text-emerald-300" /></div>
              <span className="text-xs text-white/55 leading-relaxed">Bourse · Crypto · Épargne<br/>Historique et projections au même endroit</span>
            </div>
          </div>
          <div className="relative z-10 flex items-center gap-2 text-[11px] text-white/35"><LockKeyhole className="w-3.5 h-3.5"/> Espace privé, sécurisé avec Supabase</div>
        </aside>
        <section className="px-6 py-9 sm:px-10 sm:py-12 flex flex-col justify-center">
          <div className="flex items-center gap-3 lg:hidden mb-9">
            <Image src="/nwd-icon.png" alt="Logo NWD" width={46} height={46} className="rounded-2xl"/>
            <span className="text-xl font-black tracking-[-0.06em]">NWD<span className="text-emerald-400">.</span></span>
          </div>
          <div className="mb-9">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-emerald-300 mb-4"><Sparkles className="w-4 h-4"/> Mon espace financier</div>
            <h1 className="text-3xl sm:text-[38px] font-semibold tracking-[-0.065em] leading-tight">{isSignup ? 'Créer un compte' : 'Heureux de vous revoir.'}</h1>
            <p className="text-sm text-white/45 mt-3">{isSignup ? 'Un espace clair pour faire évoluer votre patrimoine.' : 'Connectez-vous pour retrouver votre patrimoine.'}</p>
          </div>
          {children}
          <div className="text-center text-sm text-white/45 mt-7">
            {isSignup ? 'Vous avez déjà un compte ? ' : 'Pas encore de compte ? '}
            <Link href={isSignup ? '/login' : '/signup'} className="text-emerald-300 hover:text-emerald-200 font-semibold transition-colors">
              {isSignup ? 'Connexion' : 'Créer un compte'} <ArrowUpRight className="w-3.5 h-3.5 inline"/>
            </Link>
          </div>
          <p className="text-[11px] text-white/25 text-center mt-10">NWD · Votre vision financière personnelle</p>
        </section>
      </div>
    </main>
  )
}
