'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import Header from '@/components/layout/Header'
import LiabilityTable from '@/components/liabilities/LiabilityTable'
import { useLiabilities } from '@/hooks/useLiabilities'
import { formatCurrency } from '@/lib/utils'

export default function LiabilitiesPage() {
  const { liabilities, totalLiabilities, isLoading, addLiability, updateLiability, deleteLiability } = useLiabilities()
  return (
    <>
      <Header title="Dettes" />
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-32 md:pb-12">
        <Link href="/" className="text-xs text-white/45 hover:text-white flex items-center gap-2 mb-7"><ArrowLeft className="w-4 h-4" /> Retour à l’accueil</Link>
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/35 mb-2">Engagements</p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.06em] mb-7">Mes dettes<span className="text-emerald-400">.</span></h1>
        <div className="finance-surface p-6 sm:p-8 mb-6">
          <p className="text-sm text-white/40">Total des dettes déclarées</p>
          <p className="text-4xl sm:text-5xl tracking-[-0.06em] font-semibold tabular-nums mt-3">{isLoading ? '—' : formatCurrency(totalLiabilities)}</p>
          <p className="text-xs text-white/35 mt-3">{liabilities.length} engagement{liabilities.length > 1 ? 's' : ''}</p>
        </div>
        <div className="finance-surface p-4 sm:p-6">
          <LiabilityTable liabilities={liabilities} totalLiabilities={totalLiabilities} isLoading={isLoading}
            onAdd={addLiability} onUpdate={updateLiability} onDelete={deleteLiability} />
        </div>
      </main>
    </>
  )
}
