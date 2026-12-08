'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDownRight, ArrowUpRight, ArrowRight, Bitcoin, Landmark, Plus, TrendingUp, Wallet, Layers3, Target } from 'lucide-react'
import Header from '@/components/layout/Header'
import MetricCard from '@/components/dashboard/MetricCard'
import WealthEvolution from '@/components/dashboard/WealthEvolution'
import Sparkline from '@/components/dashboard/Sparkline'
import { usePortfolio } from '@/hooks/usePortfolio'
import { formatCurrency } from '@/lib/utils'
import type { AssetDetails } from '@/lib/types'

export default function FinanceHome() {
  const portfolio = usePortfolio()
  const { snapshots, categories, liabilities, netWorth, anchor, isLoading: loading } = portfolio
  const reducedMotion = useReducedMotion()
  const netLabel = anchor
    ? 'Base historique du ' + new Date(anchor.snapshot_date + 'T12:00:00').toLocaleDateString('fr-FR') + ' · mise à jour des positions'
    : 'Votre patrimoine calculé à partir de vos positions'

  const bourse = categories.stocks.total
  const crypto = categories.crypto.total
  const epargne = categories.cash.total
  const liabilitiesValue = liabilities
  const history = (field: keyof AssetDetails) => snapshots.flatMap(s => {
    const value = s.asset_details?.[field]
    return typeof value === 'number' ? [value] : []
  })
  const disclaimer = 'Crypto : CoinGecko · Actions : Yahoo non officiel (cours différés possibles) · FX : Frankfurter'

  return (
    <>
      <Header title="Accueil" />
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-32 md:pb-12">
        <div className="flex items-start justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-white/35 mb-2">Vue d’ensemble</p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.06em]">Mon patrimoine<span className="text-emerald-400">.</span></h1>
          </div>
          <Link href="/assets?add=1" className="inline-flex items-center gap-2 rounded-full bg-white text-black px-4 py-2.5 text-xs sm:text-sm font-semibold hover:bg-white/85 transition-colors shrink-0">
            <Plus className="w-4 h-4" /> <span className="hidden min-[380px]:inline">Ajouter</span><span className="min-[380px]:hidden">Actif</span>
          </Link>
        </div>

        <motion.section initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
          className="hero-wealth relative overflow-hidden rounded-[30px] border border-white/[0.13] p-6 sm:p-8 mb-7">
          <span className="chart-dot-field absolute right-0 top-0 w-3/5 h-full opacity-35 pointer-events-none" />
          <div className="absolute right-0 bottom-2 w-[62%] h-[110px] sm:h-[145px] pointer-events-none opacity-65">
            <Sparkline values={snapshots.map(s => s.net_worth)} className="w-full h-full" color="#3fe3a1" label="Historique du patrimoine net" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-sm text-white/50"><Wallet className="w-[18px] h-[18px]" /> Patrimoine net</div>
            <div className="text-[clamp(2.2rem,7vw,4.4rem)] mt-5 mb-2 font-semibold leading-none tracking-[-0.07em] tabular-nums text-white">
              {loading ? <span className="nwd-skeleton inline-block align-middle w-[min(74vw,310px)] h-[48px] sm:h-[65px] rounded-xl" role="status" aria-label="Chargement du patrimoine" /> : formatCurrency(netWorth)}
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
            href="/assets?category=stocks" note={categories.stocks.allocated > 0 ? 'Portefeuille détaillé + solde restant' : 'Montant du patrimoine existant'} loading={loading} />
          <MetricCard title="Crypto" icon={Bitcoin} value={crypto} values={history('cryptos')} color="#9680ed"
            href="/assets?category=crypto" note={categories.crypto.allocated > 0 ? 'Positions + solde restant' : 'Montant du patrimoine existant'} loading={loading} />
          <MetricCard title="Épargne" icon={Landmark} value={epargne} values={history('livrets')} color="#47c8d6"
            href="/assets?category=cash" note={categories.cash.allocated > 0 ? 'Comptes détaillés + solde restant' : 'Montant du patrimoine existant'} loading={loading} />
          <MetricCard title="Dettes" icon={ArrowDownRight} value={liabilitiesValue} values={snapshots.map(s => s.total_liabilities)}
            color="#d47a94" href="/liabilities" note="Crédits et autres engagements" loading={loading} />
        </div>

        {!loading && portfolio.positions.length === 0 && (
          <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4 mt-4">
            <Layers3 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed text-white/50">Vos anciens relevés sont conservés. <Link className="text-white underline underline-offset-2" href="/assets">Ajoutez vos lignes de portefeuille</Link> pour suivre séparément ETF, actions, cryptomonnaies et livrets.</p>
          </div>
        )}

        <div className="mt-7">
          <WealthEvolution snapshots={snapshots} isLoading={portfolio.snapshotsLoading} />
        </div>

        <Link href="/analyses?tab=projections" className="group mt-5 flex items-center justify-between gap-3 rounded-[24px] border border-emerald-300/15 bg-emerald-400/[0.065] p-5 hover:bg-emerald-400/[0.095] transition-colors">
          <div className="flex items-center gap-3"><span className="h-10 w-10 flex items-center justify-center rounded-2xl bg-emerald-400/10 text-emerald-300"><Target className="h-5 w-5" /></span>
            <div><p className="text-sm font-semibold">Mes prochains paliers</p><p className="text-xs text-white/45 mt-1">Prévoir mon patrimoine selon mon salaire et mon épargne</p></div></div>
          <ArrowRight className="h-4 w-4 text-emerald-300 group-hover:translate-x-1 transition-transform" />
        </Link>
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
