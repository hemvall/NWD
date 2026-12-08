'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight } from 'lucide-react'
import Sparkline from './Sparkline'
import { formatCurrency } from '@/lib/utils'

type Props = {
  title: string
  value: number
  values: number[]
  icon: LucideIcon
  href: string
  color?: string
  note?: string
  loading?: boolean
}

export default function MetricCard({ title, value, values, icon: Icon, href, color = '#40d79a', note, loading }: Props) {
  const reducedMotion = useReducedMotion()
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }}
      className="min-w-0"
    >
      <Link href={href} className="metric-surface group block relative min-h-[150px] sm:min-h-[168px] p-5 sm:p-6 overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400" aria-label={title + ', ' + formatCurrency(value) + ', consulter le détail'}>
        <span className="chart-dot-field absolute right-0 inset-y-0 w-[55%] opacity-40 pointer-events-none" />
        <div className="absolute right-0 bottom-3 w-[57%] h-[78px] sm:h-[96px] opacity-90 group-hover:opacity-100 transition-opacity pointer-events-none">
          <Sparkline values={values} color={color} className="w-full h-full" label={'Historique des relevés : ' + title} />
        </div>
        <div className="relative z-10 flex items-start justify-between">
          <div className="flex items-center gap-2 text-sm text-white/50">
            <Icon className="h-[18px] w-[18px] text-white/45" />
            <span>{title}</span>
          </div>
          <ArrowUpRight className="w-4 h-4 text-white/25 group-hover:text-white/70 transition-colors" />
        </div>
        <div className="relative z-10 mt-6 max-w-[65%]">
          <div className="text-[clamp(1.45rem,3vw,2.2rem)] tracking-[-0.045em] font-semibold tabular-nums text-white whitespace-nowrap">
            {loading ? <span className="nwd-skeleton inline-block align-middle w-28 max-w-full h-9 rounded-xl" role="status" aria-label="Chargement du montant" /> : formatCurrency(value)}
          </div>
          <p className="text-[10px] sm:text-xs text-white/30 mt-1.5">{note || 'Valeur déclarée'}</p>
        </div>
      </Link>
    </motion.div>
  )
}
