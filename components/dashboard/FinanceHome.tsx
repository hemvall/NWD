'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, ArrowRight, Bitcoin, Landmark, Plus, TrendingUp, Wallet, Layers3 } from 'lucide-react'
import Header from '@/components/layout/Header'
import MetricCard from '@/components/dashboard/MetricCard'
import WealthEvolution from '@/components/dashboard/WealthEvolution'
import Sparkline from '@/components/dashboard/Sparkline'
import { useAssets } from '@/hooks/useAssets'
import { useLiabilities } from '@/hooks/useLiabilities'
import { useSnapshots } from '@/hooks/useSnapshots'
import { formatCurrency } from '@/lib/utils'
import type { AssetCategory, AssetDetails } from '@/lib/types'

function valueFromHistory(details: AssetDetails | null | undefined, field: keyof AssetDetails): number | undefined {
  return typeof details?.[field] === 'number' ? details[field] : undefined
}

export default function FinanceHome() {
  const { assets, totalAssets, isLoading: assetsLoading } = useAssets()
  const { liabilities, totalLiabilities, isLoading: liabilitiesLoading } = useLiabilities()
  const { snapshots, isLoading: snapshotsLoading } = useSnapshots()
  const reducedMotion = useReducedMotion()
  const latest = snapshots[snapshots.length - 1]
  const hasLiveEntries = assets.length > 0 || liabilities.length > 0
  const netWorth = hasLiveEntries ? totalAssets - totalLiabilities : latest?.net_worth ?? 0
  const netLabel = hasLiveEntries ? 'Valeur de vos placements, moins vos dettes' : latest ? 'Dernier relevé du ' + new Date(latest.snapshot_date + 'T12:00:00').toLocaleDateString('fr-FR') : 'Commencez par ajouter vos placements'

  const categoryTotal = (category: AssetCategory, historyField: keyof AssetDetails) => {
    if (assets.length) return assets.filter(a => a.category === category).reduce((sum, a) => sum + a.value, 0)
    return valueFromHistory(latest?.asset_details, historyField) ?? 0
  }
  const bourse = categoryTotal('stocks', 'cto')
  const crypto = categoryTotal('crypto', 'cryptos')
  const epargne = categoryTotal('cash', 'livrets')
  const liabilitiesValue = hasLiveEntries ? totalLiabilities : latest?.total_liabilities ?? 0

  const history = (field: keyof AssetDetails) => snapshots.flatMap(s => {
    const value = valueFromHistory(s.asset_details, field)
    return value === undefined ? [] : [value]
  })

  const loading = assetsLoading || liabilitiesLoading || snapshotsLoading
  const disclaimer = 'Valeurs saisies manuellement · Pas de cours en temps réel'

  return (
    <>
      <Header title="Accueil" />
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-32 md:pb-12">
        <div className="flex items-start justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/35 mb-2">Vue d'ensemble</p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.06em]">Mon patrimoine<span className="text-emerald-400">.</span></h1>
          </div>
          <Link href="/assets?add=1" className="inline-flex items-center gap-2 rounded-full bg-white text-black px-4 py-2.5 text-xs sm:text-sm font-semibold hover:bg-white/85 transition-colors shrink-0">
            <Plus className="w-4 h-4" /> <span className="hidden min-[380px]:inline">Ajouter</span><span className="min-[380px]:hidden">Actif</span>
          </Link>
        </div>

        <motion.section initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="hero-wealth relative overflow-hidden rounded-[30px] border border-white/[0.13] p-6 sm:p-8 mb-7">
          <span className="chart-dot-field absolute right-0 top-0 w-3/5 h-full opacity-35 pointer-events-none" />
          <div className="absolute right-0 bottom-2 w-[62%] h-[110px] sm:h-[145px] pointer-events-none opacity-65">
            <Sparkline values={snapshots.map(s => s.net_worth)} className="w-full h-full" color="#3fe3a1" label="Historique du patrimoine net" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-sm text-white/50"><Wallet className="w-[18px] h-[18px]" /> Patrimoine net</div>
            <div className="text-[clamp(2.2rem,7vw,4.4rem)] mt-5 mb-2 font-semibold leading-none tracking-[-0.07em] tabular-nums text-white">
              {loading ? '—' : formatCurrency(netWorth)}
            </div>
            <p className="text-xs text-white/40 max-w-[220px] sm:max-w-none">{netLabel}</p>
            <Link href="/analyses" className="inline-flex gap-2 items-center mt-7 text-xs font-medium text-emerald-300 hover:text-white transition-colors">
              Voir mon évolution <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.section>

        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Mes positions</h2>
            <p className="text-xs text-white/35 mt-1">Accédez à chaque portefeuille en un geste</p>
          </div>
          <Link href="/assets" className="inline-flex items-center gap-1 text-xs text-white/55 hover:text-white transition-colors shrink-0">Tout voir <ArrowRight className="w-3.5 h-3.5" /></Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <MetricCard title="Bourse & ETF" icon={TrendingUp} value={bourse} values={history('cto')} color="#38d998"
            href="/assets?category=stocks" note={assets.length ? 'Positions enregistrées' : 'Dernier relevé disponible'} loading={loading} />
          <MetricCard title="Crypto" icon={Bitcoin} value={crypto} values={history('cryptos')} color="#9680ed"
            href="/assets?category=crypto" note={assets.length ? 'Positions enregistrées' : 'Dernier relevé disponible'} loading={loading} />
          <MetricCard title="Épargne" icon={Landmark} value={epargne} values={history('livrets')} color="#47c8d6"
            href="/assets?category=cash" note={assets.length ? 'Comptes & livrets' : 'Dernier relevé disponible'} loading={loading} />
          <MetricCard title="Dettes" icon={ArrowDownRight} value={liabilitiesValue} values={snapshots.map(s => s.total_liabilities)}
            color="#d47a94" href="/liabilities" note="Crédits et autres engagements" loading={loading} />
        </div>

        {!loading && assets.length === 0 && (
          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 mt-4">
            <Layers3 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed text-white/50">Vos anciens relevés sont conservés. <Link className="text-white underline underline-offset-2" href="/assets">Ajoutez vos lignes de portefeuille</Link> pour suivre séparément ETF, actions, cryptomonnaies et livrets.</p>
          </div>
        )}

        <div className="mt-7">
          <WealthEvolution snapshots={snapshots} isLoading={snapshotsLoading} />
        </div>
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 mt-5 px-1">
          <p className="text-[11px] text-white/30">{disclaimer}</p>
          <Link href="/analyses" className="inline-flex items-center gap-1.5 text-xs text-white/60 hover:text-white">
            Historique, projections et répartition <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </main>
    </>
  )
}
