'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Activity, CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight,
  Clock3, Flag, Footprints, Gauge, Route, ShieldCheck, Timer,
  TrendingUp, Wind, Zap,
} from 'lucide-react'
import Header from '@/components/layout/Header'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import SessionEditor from '@/components/sport/SessionEditor'
import { useRunningProgress, type RunningProgress } from '@/hooks/useRunningProgress'
import { currentTrainingWeek, GOAL_PACE, GOAL_TIME, RACE_DATE, remainingDays, TRAINING_SESSIONS, TRAINING_WEEKS, type TrainingSession } from '@/lib/sport/half-marathon-plan'

type View = 'week' | 'plan' | 'results'
const TABS: Array<{ value: View; label: string; icon: typeof Activity }> = [
  { value: 'week', label: 'Ma semaine', icon: CalendarDays },
  { value: 'plan', label: '16 semaines', icon: Route },
  { value: 'results', label: 'Bilan', icon: TrendingUp },
]

function subscribeToToday(listener: () => void) {
  window.addEventListener('focus', listener)
  document.addEventListener('visibilitychange', listener)
  const interval = window.setInterval(listener, 60_000)
  return () => {
    window.removeEventListener('focus', listener)
    document.removeEventListener('visibilitychange', listener)
    window.clearInterval(interval)
  }
}
function serverToday() { return '2026-12-14' }
function localToday() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return d.getFullYear() + '-' + month + '-' + day
}
function dateLabel(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
}
function dateCompact(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}
function km(value: number) {
  return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(value)
}
function statusLabel(status?: string) {
  return status === 'completed' ? 'Terminée' : status === 'skipped' ? 'Ignorée' : 'À faire'
}
function sessionKind(kind: TrainingSession['kind']) {
  switch (kind) {
    case 'intervals': return { icon: Zap, label: 'Fractionné', tone: 'text-amber-300', bg: 'bg-amber-300/[0.1]' }
    case 'easy': return { icon: Wind, label: 'Endurance', tone: 'text-sky-300', bg: 'bg-sky-300/[0.1]' }
    case 'long': return { icon: Route, label: 'Sortie longue', tone: 'text-emerald-300', bg: 'bg-emerald-300/[0.1]' }
    case 'test': return { icon: Gauge, label: 'Test 10 km', tone: 'text-violet-300', bg: 'bg-violet-300/[0.1]' }
    case 'race': return { icon: Flag, label: 'Jour J', tone: 'text-emerald-300', bg: 'bg-emerald-300/[0.1]' }
  }
}

function WorkoutCard({ session, progress, onOpen, compact = false }: {
  session: TrainingSession
  progress?: RunningProgress
  onOpen: () => void
  compact?: boolean
}) {
  const visual = sessionKind(session.kind)
  const Icon = visual.icon
  const completed = progress?.status === 'completed'
  const skipped = progress?.status === 'skipped'
  const date = progress?.override_date ?? session.date
  const distance = progress?.override_distance_km ?? session.distanceKm
  return (
    <button type="button" onClick={onOpen} aria-label={'Détail de ' + (progress?.override_title ?? session.title) + ' le ' + dateLabel(date)}
      className={'group w-full text-left flex items-start gap-3 sm:gap-4 rounded-[22px] border p-4 sm:p-5 transition-colors hover:border-white/25 active:scale-[0.995] ' + (completed ? 'border-emerald-400/20 bg-emerald-400/[0.045]' : 'border-white/[0.08] bg-white/[0.035]')}>
      <div className={'flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-[17px] ' + visual.bg + ' ' + visual.tone}>
        {completed ? <Check className="h-5 w-5" strokeWidth={2.5} /> : <Icon className="h-5 w-5" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-white/40 capitalize">{dateLabel(date)} · {visual.label}</span>
          <ChevronRight className="h-4 w-4 shrink-0 text-white/30 group-hover:text-white/80" />
        </div>
        <p className="mt-1 text-[15px] sm:text-base font-semibold leading-snug tracking-tight text-white">{progress?.override_title ?? session.title}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2.5 text-xs text-white/50">
          <span className="inline-flex items-center gap-1"><Footprints className="h-3.5 w-3.5" />{km(distance)} km</span>
          <span className="inline-flex items-center gap-1"><Timer className="h-3.5 w-3.5" />{progress?.override_pace ?? session.pace}</span>
        </div>
        {!compact && <p className="mt-3 text-xs sm:text-sm text-white/45 leading-relaxed line-clamp-2">{progress?.override_details ?? session.details}</p>}
        <div className="flex items-center justify-between gap-2 mt-3">
          <span className={'rounded-full px-2.5 py-1 text-[11px] font-medium ' +
            (completed ? 'bg-emerald-400/[0.13] text-emerald-300' : skipped ? 'bg-white/[0.08] text-white/45' : 'bg-white/[0.06] text-white/45')}>
            {completed ? '✓ ' : ''}{statusLabel(progress?.status)}
          </span>
          {completed && progress?.actual_distance_km != null && <span className="text-xs tabular-nums text-emerald-300/80">{km(progress.actual_distance_km)} km réalisés</span>}
        </div>
      </div>
    </button>
  )
}

export default function RunningDashboard() {
  const { entries, error, isLoading, save } = useRunningProgress()
  const today = useSyncExternalStore(subscribeToToday, localToday, serverToday)
  const [view, setView] = useState<View>('week')
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null)
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null)
  const [edited, setEdited] = useState<TrainingSession | null>(null)
  const reducedMotion = useReducedMotion()

  const activeWeek = selectedWeek ?? currentTrainingWeek(today || '2026-12-14')
  const week = TRAINING_WEEKS[activeWeek - 1]
  const byId = useMemo(() => Object.fromEntries(entries.map(item => [item.session_key, item])) as Record<string, RunningProgress>, [entries])
  const completed = TRAINING_SESSIONS.filter(session => byId[session.id]?.status === 'completed').length
  const totalKm = TRAINING_SESSIONS.reduce((sum, s) => sum + (byId[s.id]?.status === 'completed' ? (byId[s.id]?.actual_distance_km ?? 0) : 0), 0)
  const percent = Math.round(completed / TRAINING_SESSIONS.length * 100)
  const completedThisWeek = week.sessions.filter(s => byId[s.id]?.status === 'completed').length
  const remaining = remainingDays(today || '2026-12-14')
  const upcoming = TRAINING_SESSIONS
    .filter(s => byId[s.id]?.status !== 'completed' && byId[s.id]?.status !== 'skipped' && (byId[s.id]?.override_date ?? s.date) >= (today || '2026-12-14'))
    .sort((a, b) => (byId[a.id]?.override_date ?? a.date).localeCompare(byId[b.id]?.override_date ?? b.date))[0]

  function changeWeek(index: number) {
    setSelectedWeek(Math.max(1, Math.min(16, index)))
  }

  return (
    <>
      <Header title="Sport" />
      <main className="w-full max-w-6xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-36 lg:pb-12">
        <div className="mb-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/35 mb-2">Running · Objectif 2027</p>
          <h1 className="text-[32px] sm:text-4xl font-semibold tracking-[-0.06em]">Mon entraînement<span className="text-emerald-400">.</span></h1>
          <p className="text-sm text-white/40 mt-2">Ta préparation semi-marathon, séance après séance.</p>
        </div>

        <section className="relative overflow-hidden finance-surface p-5 sm:p-7 mb-4" aria-label="Objectif semi-marathon">
          <div className="pointer-events-none absolute -right-20 -top-32 h-72 w-72 rounded-full bg-emerald-500/[0.075] blur-3xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-1.5 text-[11px] font-medium text-emerald-300">
                <Flag className="h-3.5 w-3.5" /> 4 avril 2027 · Namur
              </div>
              <p className="mt-4 text-sm text-white/55">Objectif semi-marathon</p>
              <p className="mt-0.5 text-[42px] sm:text-5xl leading-tight font-semibold tracking-[-0.065em] tabular-nums">{GOAL_TIME}</p>
              <div className="flex items-center gap-3 mt-2 text-sm text-white/50">
                <span className="inline-flex items-center gap-1.5"><Timer className="h-4 w-4" />{GOAL_PACE}</span>
                <span className="text-white/20">·</span>
                <span>{today > RACE_DATE ? 'Course passée' : remaining + ' jours restants'}</span>
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-white/35 max-w-xs">Objectif ambitieux à valider en mars. Plan B : 1h45 à 4:58/km.</p>
            </div>
            <div className="shrink-0 flex flex-col items-center gap-2" aria-label={percent + '% des séances terminées'}>
              <div className="relative h-24 w-24 sm:h-32 sm:w-32">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="60" cy="60" r="52" stroke="rgba(255,255,255,.085)" strokeWidth="8" fill="none" />
                  <circle cx="60" cy="60" r="52" stroke="#52db9b" strokeWidth="8" strokeLinecap="round" fill="none"
                    strokeDasharray={2 * Math.PI * 52} strokeDashoffset={2 * Math.PI * 52 * (1 - percent / 100)} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl sm:text-3xl font-semibold tracking-tighter tabular-nums">{percent}%</span>
                  <span className="text-[9px] uppercase tracking-wider text-white/40">effectué</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-7">
          <div className="finance-surface p-3.5 sm:p-5">
            <div className="flex items-center gap-1 text-white/45 text-[10px] sm:text-xs"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> Séances</div>
            <p className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight tabular-nums">{completed}<span className="text-xs text-white/35 font-normal">/48</span></p>
          </div>
          <div className="finance-surface p-3.5 sm:p-5">
            <div className="flex items-center gap-1 text-white/45 text-[10px] sm:text-xs"><Footprints className="h-3.5 w-3.5 text-sky-300" /> Km courus</div>
            <p className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight tabular-nums">{km(totalKm)}</p>
          </div>
          <div className="finance-surface p-3.5 sm:p-5">
            <div className="flex items-center gap-1 text-white/45 text-[10px] sm:text-xs"><CalendarDays className="h-3.5 w-3.5 text-amber-300" /> Semaine</div>
            <p className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight tabular-nums">{currentTrainingWeek(today || '2026-12-14')}<span className="text-xs text-white/35 font-normal">/16</span></p>
          </div>
        </div>

        <div role="tablist" aria-label="Sport, affichage" className="grid grid-cols-3 gap-1.5 rounded-[22px] border border-white/[0.08] bg-white/[0.035] p-1.5 mb-6">
          {TABS.map(item => {
            const Icon = item.icon
            return <button role="tab" aria-selected={view === item.value} key={item.value} type="button" onClick={() => setView(item.value)}
              className={'min-h-11 flex items-center justify-center gap-1.5 rounded-2xl text-[12px] sm:text-sm font-medium transition-colors ' + (view === item.value ? 'bg-white text-black shadow-sm' : 'text-white/45 hover:text-white')}>
              <Icon className="h-4 w-4 shrink-0" />{item.label}
            </button>
          })}
        </div>

        {error && <div role="alert" className="mb-5 rounded-2xl border border-red-300/20 bg-red-300/[0.06] p-4 text-sm text-red-100">
          Sauvegarde indisponible : {error.message}. Le programme reste consultable, mais les modifications ne peuvent pas être enregistrées.
        </div>}
        {isLoading && !error && <p role="status" className="text-xs text-white/40 mb-4">Synchronisation de ton suivi…</p>}

        <AnimatePresence mode="wait" initial={false}>
          {view === 'week' && <motion.div key="week" initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}>
            <div className="flex items-center justify-between mb-4">
              <div><p className="text-[11px] uppercase tracking-[0.14em] text-white/40">Cette préparation</p><h2 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight">Semaine {activeWeek} <span className="text-white/35 font-normal text-base">/ 16</span></h2></div>
              <div className="flex items-center gap-1">
                <button aria-label="Semaine précédente" type="button" disabled={activeWeek <= 1} onClick={() => changeWeek(activeWeek - 1)} className="h-10 w-10 flex items-center justify-center rounded-full bg-white/[0.06] disabled:opacity-20 hover:bg-white/[0.13]"><ChevronLeft className="h-4 w-4" /></button>
                <button aria-label="Semaine suivante" type="button" disabled={activeWeek >= 16} onClick={() => changeWeek(activeWeek + 1)} className="h-10 w-10 flex items-center justify-center rounded-full bg-white/[0.06] disabled:opacity-20 hover:bg-white/[0.13]"><ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-2">
              {TRAINING_WEEKS.map(w => <button key={w.number} type="button" aria-pressed={activeWeek === w.number} onClick={() => changeWeek(w.number)}
                className={'shrink-0 h-10 min-w-14 rounded-full px-3 text-xs font-medium border transition-colors ' + (activeWeek === w.number ? 'bg-white text-black border-white' : 'bg-white/[0.03] border-white/[0.08] text-white/45 hover:text-white')}>S{w.number}</button>)}
            </div>
            <div className="finance-surface p-4 sm:p-5 mb-3">
              <div className="flex items-center justify-between gap-2"><span className="text-xs text-white/45">{week.phase} · {dateCompact(week.startDate)} au {dateCompact(week.sessions[2].date)}</span><span className="text-xs text-white/65 font-medium">{completedThisWeek}/3 séances</span></div>
              <div className="h-1.5 bg-white/[0.08] rounded-full mt-3 overflow-hidden"><div className="h-full rounded-full bg-emerald-400 transition-[width] duration-300" style={{ width: completedThisWeek / 3 * 100 + '%' }} /></div>
              <div className="flex justify-between gap-3 items-center mt-4">
                <p className="text-sm text-white/60">{week.note}</p>
                <p className="text-xs text-white/40 whitespace-nowrap">{km(week.totalKm)} km prévus</p>
              </div>
            </div>
            <div className="space-y-3">
              {[...week.sessions].sort((a, b) => (byId[a.id]?.override_date ?? a.date).localeCompare(byId[b.id]?.override_date ?? b.date)).map(s =>
                <WorkoutCard key={s.id} session={s} progress={byId[s.id]} onOpen={() => setEdited(s)} />)}
            </div>
            {upcoming && <div className="mt-7 flex items-center gap-2 text-xs text-white/40">
              <Clock3 className="w-4 h-4 text-emerald-300" /> Prochaine séance prévue : <button type="button" className="text-white/80 underline underline-offset-4" onClick={() => { setSelectedWeek(upcoming.week); setEdited(upcoming) }}>{dateLabel(byId[upcoming.id]?.override_date ?? upcoming.date)}</button>
            </div>}
          </motion.div>}

          {view === 'plan' && <motion.div key="plan" initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}>
            <div className="flex items-end justify-between gap-3 mb-5">
              <div><p className="text-[11px] uppercase tracking-[0.14em] text-white/40">Vue d’ensemble</p><h2 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight">Les 16 semaines</h2></div>
              <p className="text-xs text-white/40">3 sorties / semaine</p>
            </div>
            <div className="space-y-2.5">
              {TRAINING_WEEKS.map(w => {
                const done = w.sessions.filter(s => byId[s.id]?.status === 'completed').length
                const expanded = (expandedWeek ?? currentTrainingWeek(today || '2026-12-14')) === w.number
                return <section key={w.number} className="finance-surface overflow-hidden">
                  <button type="button" onClick={() => setExpandedWeek(expanded ? 0 : w.number)} aria-expanded={expanded}
                    className="flex w-full items-center gap-3 px-4 py-4 sm:px-5 text-left">
                    <div className={'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 text-xs font-semibold ' + (done === 3 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-white/[0.07] text-white/70')}>{done === 3 ? <Check className="w-5 h-5" /> : 'S' + w.number}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold">Semaine {w.number} <span className="text-white/35 font-normal">· {w.phase}</span></p>
                      <p className="mt-1 text-xs text-white/40">{dateCompact(w.startDate)} – {dateCompact(w.sessions[2].date)} · {km(w.totalKm)} km</p>
                    </div>
                    <span className="text-[11px] text-white/40">{done}/3</span>
                    <ChevronRight className={'w-4 h-4 text-white/45 transition-transform ' + (expanded ? 'rotate-90' : '')} />
                  </button>
                  {expanded && <div className="border-t border-white/[0.06] px-3 pb-3 pt-3 sm:px-4 space-y-2">
                    <p className="text-xs text-white/45 px-1 pb-1">{w.note}</p>
                    {w.sessions.map(s => <WorkoutCard key={s.id} session={s} progress={byId[s.id]} compact onOpen={() => setEdited(s)} />)}
                  </div>}
                </section>
              })}
            </div>
          </motion.div>}

          {view === 'results' && <motion.div key="results" initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reducedMotion ? undefined : { opacity: 0 }} transition={{ duration: 0.18 }}>
            <div className="mb-4"><p className="text-[11px] uppercase tracking-[0.14em] text-white/40">Historique personnel</p><h2 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight">Ton bilan</h2></div>
            <div className="finance-surface p-5 sm:p-6 mb-4">
              <p className="text-sm font-medium">Volume réellement enregistré</p>
              <p className="text-xs text-white/40 mt-1">Les km ne sont comptés que si tu les renseignes sur une séance terminée.</p>
              <div className="mt-6 space-y-4">
                {TRAINING_WEEKS.map(w => {
                  const actual = w.sessions.reduce((sum, s) => sum + (byId[s.id]?.status === 'completed' ? (byId[s.id]?.actual_distance_km ?? 0) : 0), 0)
                  const done = w.sessions.filter(s => byId[s.id]?.status === 'completed').length
                  return <button key={w.number} type="button" onClick={() => { setSelectedWeek(w.number); setView('week') }} className="w-full group text-left">
                    <div className="flex items-center justify-between gap-2 text-xs mb-1.5"><span className="text-white/65 group-hover:text-white">Semaine {w.number} <span className="text-white/30">({done}/3)</span></span><span className="tabular-nums text-white/45">{km(actual)} / {km(w.totalKm)} km</span></div>
                    <div className="h-2.5 w-full rounded-full overflow-hidden bg-white/[0.07]">
                      <div className="h-full bg-emerald-400/80 rounded-full transition-[width] duration-300" style={{ width: Math.min(100, actual / w.totalKm * 100) + '%' }} />
                    </div>
                  </button>
                })}
              </div>
            </div>
            <div className="finance-surface p-5 sm:p-6">
              <div className="flex items-start gap-3"><ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                <div><h3 className="font-semibold text-sm">Points de contrôle avant Namur</h3>
                  <p className="text-sm text-white/55 mt-2 leading-relaxed">Début mars : 3 × 3 km à 4:44–4:48/km maîtrisés. Le 21 mars : test 10 km vers 45:00–45:30 si les conditions le permettent. Si les séances restent difficiles, partir à 4:58/km pour viser 1h45.</p>
                  <p className="text-xs text-white/35 mt-3">Avec la musculation : allège les jambes si nécessaire ; garde les semaines de récupération.</p>
                </div>
              </div>
            </div>
          </motion.div>}
        </AnimatePresence>

        <Dialog open={edited !== null} onOpenChange={open => { if (!open) setEdited(null) }}>
          <DialogContent className="bg-[#111214] border border-white/[0.13] rounded-[26px] p-5 sm:p-6 w-[calc(100%-1rem)] sm:max-w-xl max-h-[90dvh] overflow-y-auto gap-4">
            <DialogHeader className="text-left pr-8">
              <DialogTitle className="text-xl tracking-tight">Journal de séance</DialogTitle>
              <DialogDescription>Modifie le programme et retrouve ton suivi sur tous tes appareils.</DialogDescription>
            </DialogHeader>
            {edited && <SessionEditor key={edited.id} session={edited} progress={byId[edited.id]} onSave={save} onClose={() => setEdited(null)} />}
          </DialogContent>
        </Dialog>
      </main>
    </>
  )
}
