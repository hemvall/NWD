'use client'

import { useId } from 'react'
import { motion, useReducedMotion } from 'framer-motion'

type Props = {
  values: number[]
  color?: string
  label?: string
  className?: string
}

export default function Sparkline({ values, color = '#35d99a', label = 'Évolution', className = '' }: Props) {
  const gradientId = useId().replace(/:/g, '')
  const reducedMotion = useReducedMotion()
  const data = values.filter(Number.isFinite)
  if (data.length < 2) {
    return <div className={'flex items-center justify-center text-[10px] text-white/25 ' + className}>Pas encore d'historique</div>
  }

  const width = 270
  const height = 94
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = Math.max(max - min, Math.abs(max) * 0.02, 1)
  const points = data.map((value, i) => ({
    x: 7 + (i / (data.length - 1)) * (width - 14),
    y: height - 12 - ((value - min) / span) * (height - 29),
  }))
  const first = points[0]
  const last = points[points.length - 1]
  let line = 'M ' + first.x + ' ' + first.y
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const point = points[i]
    const middle = (prev.x + point.x) / 2
    line += ' C ' + middle + ' ' + prev.y + ', ' + middle + ' ' + point.y + ', ' + point.x + ' ' + point.y
  }
  const area = line + ' L ' + last.x + ' ' + height + ' L ' + first.x + ' ' + height + ' Z'

  return (
    <svg viewBox="0 0 270 94" preserveAspectRatio="none" role="img" aria-label={label} className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={'url(#' + gradientId + ')'} />
      <motion.path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reducedMotion ? false : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.05, ease: [0.2, 0.8, 0.2, 1] }}
      />
      <circle cx={last.x} cy={last.y} r="5.6" fill="white" opacity="0.16" />
      <circle cx={last.x} cy={last.y} r="3.1" fill="white" />
    </svg>
  )
}
