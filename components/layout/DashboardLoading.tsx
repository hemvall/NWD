'use client'

import { usePathname } from 'next/navigation'
import Header from '@/components/layout/Header'

function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={'nwd-skeleton ' + className} />
}

export default function DashboardLoading() {
  const pathname = usePathname()
  const isAssets = pathname.startsWith('/assets')
  const isAnalyses = pathname.startsWith('/analyses')
  const isSettings = pathname.startsWith('/settings')
  const isDebts = pathname.startsWith('/liabilities')
  const title = isAssets ? 'Portefeuilles' : isAnalyses ? 'Analyses' : isSettings ? 'Paramètres' : isDebts ? 'Dettes' : 'Accueil'

  return (
    <div aria-busy="true" aria-label={'Chargement de ' + title} role="status" className="min-w-0 flex-1">
      <span className="sr-only">Chargement de la page {title}</span>
      <Header title={title} />
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-32 md:pb-12">
        <div className="mb-7 space-y-3">
          <Skeleton className="w-24 h-3 rounded-full" />
          <Skeleton className="w-[min(72%,300px)] h-9 sm:h-10 rounded-xl" />
          <Skeleton className="w-[min(85%,350px)] h-3 rounded-full" />
        </div>

        {isAssets ? (
          <>
            <section className="finance-surface p-6 sm:p-8 mb-6 space-y-6">
              <Skeleton className="w-40 h-3 rounded-full" />
              <Skeleton className="w-52 h-11 rounded-xl" />
              <div className="border-t border-white/[0.065] pt-5"><Skeleton className="w-60 h-3 rounded-full" /></div>
            </section>
            <div className="flex gap-2 mb-5 overflow-hidden">
              {[0, 1, 2, 3].map(i => <Skeleton key={i} className="w-[102px] h-10 shrink-0 rounded-full" />)}
            </div>
            <Skeleton className="w-full h-12 rounded-2xl mb-5" />
            <div className="space-y-3">
              {[0, 1, 2].map(i => (
                <div key={i} className="finance-surface flex items-center gap-3 p-5">
                  <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2"><Skeleton className="w-28 h-3 rounded-full" /><Skeleton className="w-20 h-2.5 rounded-full" /></div>
                  <Skeleton className="w-24 h-5 rounded-lg" />
                </div>
              ))}
            </div>
          </>
        ) : isAnalyses ? (
          <>
            <div className="flex gap-2 mb-5">
              {[0, 1, 2].map(i => <Skeleton key={i} className="w-28 h-11 rounded-full" />)}
            </div>
            <section className="finance-surface p-5 sm:p-7 space-y-5">
              <Skeleton className="w-48 h-5 rounded-xl" />
              <Skeleton className="w-60 h-3 rounded-full" />
              <Skeleton className="w-full h-[230px] sm:h-[285px] rounded-2xl" />
            </section>
            <div className="grid sm:grid-cols-2 gap-3 mt-4">
              {[0, 1].map(i => <Skeleton key={i} className="h-40 rounded-[26px]" />)}
            </div>
          </>
        ) : isSettings || isDebts ? (
          <div className="space-y-4">
            <section className="finance-surface p-6 space-y-4">
              <Skeleton className="w-40 h-5 rounded-xl" />
              <Skeleton className="w-3/4 h-3 rounded-full" />
              <Skeleton className="w-full h-12 rounded-xl" />
              <Skeleton className="w-full h-12 rounded-xl" />
            </section>
            <Skeleton className="w-full h-36 rounded-[26px]" />
          </div>
        ) : (
          <>
            <section className="hero-wealth rounded-[30px] border border-white/[0.13] p-6 sm:p-8 mb-7 space-y-6">
              <Skeleton className="w-36 h-4 rounded-full" />
              <Skeleton className="w-[min(75%,310px)] h-12 sm:h-16 rounded-xl" />
              <Skeleton className="w-44 h-3 rounded-full" />
              <Skeleton className="w-32 h-3 rounded-full" />
            </section>
            <div className="flex justify-between items-center mb-4">
              <Skeleton className="w-36 h-6 rounded-xl" />
              <Skeleton className="w-16 h-3 rounded-full" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="metric-surface min-h-[150px] sm:min-h-[168px] p-5 space-y-7">
                  <Skeleton className="w-32 h-4 rounded-full" />
                  <Skeleton className="w-36 h-9 rounded-lg" />
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
