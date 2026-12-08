'use client'

import { useMemo, useState } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import { motion, useReducedMotion } from 'framer-motion'
import type { NetWorthSnapshot } from '@/lib/types'
import { formatCurrency } from '@/lib/utils'

type Period = '6M' | '12M' | 'TOUT'
type Props = { snapshots: NetWorthSnapshot[]; isLoading: boolean }

export default function WealthEvolution({ snapshots, isLoading }: Props) {
  const [period, setPeriod] = useState<Period>('12M')
  const reducedMotion = useReducedMotion()
  const values = useMemo(() => {
    const sorted = [...snapshots].sort((a, b) => a.snapshot_date.localeCompare(b.snapshot_date))
    if (period === 'TOUT' || !sorted.length) return sorted
    const latest = new Date(sorted[sorted.length - 1].snapshot_date + 'T12:00:00')
    latest.setMonth(latest.getMonth() - (period === '6M' ? 6 : 12))
    return sorted.filter(s => new Date(s.snapshot_date + 'T12:00:00') >= latest)
  }, [snapshots, period])

  const points = values.map(s => ({
    date: s.snapshot_date,
    dateLabel: new Date(s.snapshot_date + 'T12:00:00').toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
    value: s.net_worth,
  }))
  const first = points[0]?.value
  const last = points[points.length - 1]?.value
  const delta = points.length > 1 ? last - first : null

  return (
    <section className="finance-surface p-5 sm:p-7" aria-label="Évolution du patrimoine">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-[11px] uppercase tracking-[0.17em] text-white/35">Votre progression</p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mt-1">Évolution du patrimoine</h2>
          <p className="text-xs text-white/35 mt-1">D'après vos relevés enregistrés</p>
        </div>
        <div className="flex p-1 rounded-full bg-white/[0.05] border border-white/[0.07]" role="group" aria-label="Période">
          {(['6M', '12M', 'TOUT'] as const).map(p => (
            <button type="button" key={p} onClick={() => setPeriod(p)} aria-pressed={period === p}
              className={'px-3 py-1.5 rounded-full text-[11px] font-medium transition-colors ' + (p === period ? 'bg-white text-black' : 'text-white/45 hover:text-white')}>
              {p === 'TOUT' ? 'Tout' : p}
            </button>
          ))}
        </div>
      </div>
      {delta !== null && <p className={'mt-5 text-sm font-medium tabular-nums ' + (delta >= 0 ? 'text-emerald-400' : 'text-rose-400')}>{delta >= 0 ? '+' : ''}{formatCurrency(delta)} sur la période</p>}
      <motion.div initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="h-[220px] sm:h-[260px] w-full mt-5">
        {isLoading ? (
          <div className="h-full rounded-2xl bg-white/[0.04] animate-pulse" />
        ) : points.length < 2 ? (
          <div className="h-full flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-white/10">
            <p className="text-sm text-white/60">Pas encore assez d'historique</p>
            <p className="text-xs text-white/30 mt-1">Deux relevés suffisent à afficher une courbe.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 12, right: 7, bottom: 0, left: 7 }}>
              <defs>
                <linearGradient id="finance-area-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38db9b" stopOpacity={0.24} />
                  <stop offset="100%" stopColor="#38db9b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="dateLabel" axisLine={false} tickLine={false} interval="preserveStartEnd"
                tick={{ fill: '#777a80', fontSize: 11 }} dy={8} />
              <Tooltip cursor={{ stroke: '#ffffff30', strokeDasharray: '3 5' }} content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const row = payload[0].payload as { date: string; value: number }
                return <div className="rounded-2xl border border-white/15 bg-[#161719] px-4 py-3 shadow-2xl">
                  <p className="text-xs text-white/45">{new Date(row.date + 'T12:00:00').toLocaleDateString('fr-FR')}</p>
                  <p className="text-base text-white font-semibold mt-1">{formatCurrency(row.value)}</p>
                </div>
              }} />
              <Area type="monotone" dataKey="value" stroke="#38db9b" strokeWidth={2.7}
                fill="url(#finance-area-fill)" activeDot={{ r: 5, fill: '#fff', stroke: '#38db9b', strokeWidth: 3 }}
                dot={false} isAnimationActive={!reducedMotion} animationDuration={900} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </motion.div>
    </section>
  )
}
