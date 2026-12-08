'use client'

import { useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { History, PieChart, TrendingUp } from 'lucide-react'
import Header from '@/components/layout/Header'
import WealthEvolution from '@/components/dashboard/WealthEvolution'
import ComparisonView from '@/components/dashboard/ComparisonView'
import SavingsRate from '@/components/dashboard/SavingsRate'
import SnapshotManager from '@/components/dashboard/SnapshotManager'
import ForecastStudio from '@/components/dashboard/ForecastStudio'
import MonteCarloSimulator from '@/components/dashboard/MonteCarloSimulator'
import AllocationDonut from '@/components/dashboard/AllocationDonut'
import CategoryBreakdown from '@/components/dashboard/CategoryBreakdown'
import GoalTracker from '@/components/dashboard/GoalTracker'
import KPIIndicators from '@/components/dashboard/KPIIndicators'
import { usePortfolio } from '@/hooks/usePortfolio'
import { useSnapshots } from '@/hooks/useSnapshots'
import { useLiabilities } from '@/hooks/useLiabilities'
import { useGoal } from '@/hooks/useGoal'
import type { NetWorthSnapshot, AssetDetails } from '@/lib/types'

type Tab = 'historique' | 'projections' | 'repartition'
const TABS: { id: Tab; label: string; icon: typeof History }[] = [
  { id: 'historique', label: 'Historique', icon: History },
  { id: 'projections', label: 'Projections', icon: TrendingUp },
  { id: 'repartition', label: 'Répartition', icon: PieChart },
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="finance-surface p-5 sm:p-6">
    <h2 className="text-base font-semibold tracking-tight mb-5">{title}</h2>
    {children}
  </section>
}

function routeTab(): Tab {
  if (typeof window === 'undefined') return 'historique'
  const requested = new URLSearchParams(window.location.search).get('tab')
  return requested === 'projections' || requested === 'repartition' ? requested : 'historique'
}
function subscribeToRouteTab(listener: () => void) {
  window.addEventListener('popstate', listener)
  return () => window.removeEventListener('popstate', listener)
}
function serverTab(): Tab { return 'historique' }

export default function AnalysesPage() {
  const initialTab = useSyncExternalStore(subscribeToRouteTab, routeTab, serverTab)
  const [tabOverride, setTabOverride] = useState<Tab | null>(null)
  const tab = tabOverride ?? initialTab
  function navigateTab(next: Tab) {
    setTabOverride(next)
    window.history.replaceState(null, '', next === 'historique' ? '/analyses' : '/analyses?tab=' + next)
  }
  const portfolio = usePortfolio()
  const { liabilities } = useLiabilities()
  const { snapshots, isLoading: snapshotsLoading, upsertSnapshot, deleteSnapshot } = useSnapshots()
  const { goal, isLoading: goalLoading } = useGoal()
  const reducedMotion = useReducedMotion()
  const latestSnapshot = snapshots[snapshots.length - 1] ?? null
  const anchor = portfolio.anchor?.asset_details
  const breakdown: AssetDetails = {
    immobilier: portfolio.categories.real_estate.total,
    cto: portfolio.categories.stocks.total,
    livrets: portfolio.categories.cash.total,
    cryptos: portfolio.categories.crypto.total,
    voiture: anchor?.voiture ?? 0,
    montres: Math.max(0, (anchor?.montres ?? 0) + (portfolio.categories.collection.total - portfolio.categories.collection.baseline)),
    cartesPokemon: anchor?.cartesPokemon ?? 0,
    jeuxPokemon: anchor?.jeuxPokemon ?? 0,
    autres: Math.max(0, portfolio.categories.other.total - (anchor?.voiture ?? 0)) + portfolio.categories.retirement.total,
  }
  const liveSnapshot: NetWorthSnapshot = {
    ...(latestSnapshot ?? { id: 'preview', user_id: '', snapshot_date: new Date().toISOString().slice(0,10) }),
    total_assets: portfolio.totalAssets, total_liabilities: portfolio.liabilities,
    net_worth: portfolio.netWorth, asset_details: breakdown,
  }
  const netWorth = portfolio.netWorth


  return (
    <>
      <Header title="Analyses" />
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-32 md:pb-12">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/35 mb-2">Aller plus loin</p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.06em]">Analyses<span className="text-emerald-400">.</span></h1>
        <p className="text-sm text-white/40 mt-2 mb-7">Historique, répartition et simulations financières.</p>

        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-3 no-scrollbar" role="group" aria-label="Type d'analyse">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} aria-pressed={tab === id} onClick={() => navigateTab(id)}
              className={'rounded-full px-4 py-2.5 text-sm flex items-center gap-2 whitespace-nowrap border transition-colors ' + (tab === id ? 'bg-white text-black border-white' : 'bg-white/[0.04] border-white/[0.08] text-white/50 hover:text-white')}>
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -7 }} transition={{ duration: 0.22 }} className="space-y-4 mt-4">
            {tab === 'historique' && <>
              <WealthEvolution snapshots={snapshots} isLoading={snapshotsLoading} />
              <Section title="Comparer mes relevés"><ComparisonView snapshots={snapshots} isLoading={snapshotsLoading} /></Section>
              <Section title="Épargne mensuelle"><SavingsRate snapshots={snapshots} isLoading={snapshotsLoading} /></Section>
              <Section title="Tous mes relevés"><SnapshotManager snapshots={snapshots} liabilities={liabilities} isLoading={snapshotsLoading} onSave={upsertSnapshot} onDelete={deleteSnapshot} /></Section>
            </>}
            {tab === 'projections' && <>
              <ForecastStudio initial={{
                netWorth: portfolio.netWorth,
                stocks: portfolio.categories.stocks.total,
                crypto: portfolio.categories.crypto.total,
                cash: portfolio.categories.cash.total,
              }} goalAmount={goal?.target_net_worth} isLoading={portfolio.isLoading} />
              <details className="finance-surface p-5 sm:p-6 group">
                <summary className="cursor-pointer font-semibold text-sm text-white/80 hover:text-white">Outils avancés : simulation probabiliste et indicateurs</summary>
                <div className="space-y-5 mt-5 border-t border-white/[0.07] pt-5">
                  <p className="text-xs text-white/40">La simulation Monte-Carlo utilise ses propres hypothèses indépendantes du profil ci-dessus.</p>
                  <Section title="Monte-Carlo"><MonteCarloSimulator latestSnapshot={liveSnapshot} totalLiabilities={portfolio.liabilities} isLoading={portfolio.isLoading} /></Section>
                  <Section title="Indicateurs"><KPIIndicators snapshots={snapshots} goal={goal} isLoading={snapshotsLoading || goalLoading} /></Section>
                  <Section title="Objectif historique"><GoalTracker goal={goal} netWorth={netWorth} isLoading={goalLoading} /></Section>
                </div>
              </details>
            </>}
            {tab === 'repartition' && <>
              <Section title="Allocation de mes actifs"><AllocationDonut assets={portfolio.assets} assetDetails={breakdown} totalAssets={portfolio.totalAssets} isLoading={portfolio.isLoading} /></Section>
              <Section title="Détail des catégories"><CategoryBreakdown assets={portfolio.assets} liabilities={liabilities} assetDetails={breakdown} liabilityDetails={latestSnapshot?.liability_details} isLoading={portfolio.isLoading} /></Section>
            </>}
          </motion.div>
        </AnimatePresence>
      </main>
    </>
  )
}
