'use client'

import { useMemo } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { ChartPie } from 'lucide-react'
import { forecastAllocation, type ForecastAllocationKey, type ForecastPoint } from '@/lib/forecast'
import { formatCurrency } from '@/lib/utils'

type Props = {
  point: ForecastPoint
  horizonLabel: string
  scenarioLabel: string
  adjustedForInflation: boolean
  inflationPct: number
}

const META: Record<ForecastAllocationKey, { name: string; color: string }> = {
  stocks: { name: 'Bourse & ETF', color: '#3bd996' },
  crypto: { name: 'Crypto', color: '#a18af5' },
  cash: { name: 'Épargne', color: '#56cbd5' },
}
const money = (value: number) => formatCurrency(Math.round(value))

/**
 * Donut scoped to the three projected liquid/investable categories.
 * Do not turn point.otherNet into a slice: it may be negative because
 * it includes outstanding liabilities.
 */
export default function ForecastAllocationDonut({
  point, horizonLabel, scenarioLabel, adjustedForInflation, inflationPct,
}: Props) {
  const reduceMotion = useReducedMotion()
  const inflationFactor = adjustedForInflation
    ? Math.pow(1 + inflationPct / 100, point.month / 12)
    : 1
  const { slices, total } = useMemo(
    () => forecastAllocation(point, inflationFactor),
    [point, inflationFactor],
  )
  const visibleSlices = slices.filter(item => item.value > 0).map(item => ({
    ...item, name: META[item.key].name,
  }))
  const netWorthAtHorizon = adjustedForInflation ? point.real : point.nominal

  return (
    <section className="rounded-[24px] sm:rounded-[28px] border border-white/[0.09] bg-[linear-gradient(140deg,rgba(28,30,33,0.76),rgba(12,13,16,0.88))] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.17em] text-white/40">
            <ChartPie className="w-4 h-4 text-emerald-300" />
            Allocation future
          </div>
          <h3 className="text-lg sm:text-xl font-semibold tracking-tight mt-2">Répartition estimée</h3>
          <p className="text-xs text-white/40 mt-1">
            {horizonLabel} · Scénario {scenarioLabel.toLowerCase()}
          </p>
        </div>
        <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 text-[11px] text-white/40">
          {adjustedForInflation ? 'Euros constants' : 'Euros courants'}
        </span>
      </div>

      <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] items-center gap-3 sm:gap-8 mt-4">
        <div
          className="relative w-full h-[230px] sm:h-[258px]"
          role="img"
          aria-label={'Répartition des placements ' + horizonLabel + ' : ' +
            slices.map(item => META[item.key].name + ' ' + item.percent.toFixed(1) + ' %').join(', ')}
        >
          {visibleSlices.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={visibleSlices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={74}
                  outerRadius={103}
                  paddingAngle={visibleSlices.length > 1 ? 2 : 0}
                  cornerRadius={6}
                  stroke="#111316"
                  strokeWidth={2}
                  animationDuration={580}
                  isAnimationActive={!reduceMotion}
                >
                  {visibleSlices.map(item => <Cell key={item.key} fill={META[item.key].color} />)}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null
                    const item = payload[0].payload as (typeof visibleSlices)[number]
                    return (
                      <div className="rounded-2xl bg-[#1a1b1e] border border-white/15 shadow-2xl px-3 py-2.5">
                        <p className="text-xs text-white/50">{item.name}</p>
                        <p className="font-semibold tabular-nums text-sm text-white mt-1">{money(item.value)}</p>
                      </div>
                    )
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="absolute top-1/2 left-1/2 h-[206px] w-[206px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[28px] border-white/[0.07]" />
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <p className="text-[11px] text-white/35">Placements</p>
            <p className="text-[clamp(1.15rem,4vw,1.65rem)] font-semibold tracking-[-0.06em] tabular-nums text-white mt-0.5">
              {money(total)}
            </p>
            <p className="text-[10px] text-white/30">à l’échéance</p>
          </div>
        </div>

        <div className="space-y-2.5 min-w-0">
          {slices.map(item => (
            <div key={item.key} className="rounded-2xl border border-white/[0.065] bg-white/[0.025] px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex gap-2.5 items-center min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: META[item.key].color }} />
                  <span className="text-sm font-medium text-white/75 truncate">{META[item.key].name}</span>
                </div>
                <span className="text-xs text-white/50 tabular-nums shrink-0">
                  {item.percent.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %
                </span>
              </div>
              <p className="font-semibold tabular-nums tracking-tight text-base mt-2">{money(item.value)}</p>
              <div className="mt-2.5 h-[3px] rounded-full bg-white/[0.065] overflow-hidden">
                <div className="h-full rounded-full transition-[width] duration-500"
                  style={{ backgroundColor: META[item.key].color, width: item.percent + '%' }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-white/35 mt-4 border-t border-white/[0.06] pt-4">
        {total > 0
          ? 'Pourcentages calculés sur les placements simulés uniquement.'
          : 'Aucun placement projeté pour cette échéance.'}
        {' '}Le patrimoine net total ({money(netWorthAtHorizon)}) comprend aussi les autres actifs et les dettes,
        qui ne peuvent pas être représentés fidèlement dans cette roue.
      </p>
    </section>
  )
}
