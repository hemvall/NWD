'use client'

import { useState } from 'react'
import { CalendarDays, Check, Clock3, PencilLine, RotateCcw, Save, Target, TimerReset } from 'lucide-react'
import type { TrainingSession } from '@/lib/sport/half-marathon-plan'
import type { RunningProgress, RunStatus, RunUpdate } from '@/hooks/useRunningProgress'

interface Props {
  session: TrainingSession
  progress?: RunningProgress
  onSave: (id: string, value: RunUpdate) => Promise<void>
  onClose: () => void
}

const INPUT = 'w-full rounded-2xl border border-white/[0.1] bg-white/[0.045] px-4 py-3 text-[15px] text-white placeholder:text-white/25 focus:outline-none focus:ring-2 focus:ring-emerald-400/40'
const LABEL = 'mb-2 block text-[11px] font-medium uppercase tracking-[0.12em] text-white/45'
const clean = (text: string) => text.trim() || null
const formatDay = (date: string) => new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

export default function SessionEditor({ session, progress, onSave, onClose }: Props) {
  const [status, setStatus] = useState<RunStatus>(progress?.status ?? 'planned')
  const [actualKm, setActualKm] = useState(progress?.actual_distance_km?.toString() ?? '')
  const [actualPace, setActualPace] = useState(progress?.actual_pace ?? '')
  const [rpe, setRpe] = useState(progress?.rpe?.toString() ?? '')
  const [notes, setNotes] = useState(progress?.notes ?? '')
  const [editPlan, setEditPlan] = useState(false)
  const [date, setDate] = useState(progress?.override_date ?? session.date)
  const [title, setTitle] = useState(progress?.override_title ?? session.title)
  const [details, setDetails] = useState(progress?.override_details ?? session.details)
  const [pace, setPace] = useState(progress?.override_pace ?? session.pace)
  const [distance, setDistance] = useState((progress?.override_distance_km ?? session.distanceKm).toString())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const resetPlan = () => {
    setDate(session.date)
    setTitle(session.title)
    setDetails(session.details)
    setPace(session.pace)
    setDistance(String(session.distanceKm))
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const plannedKm = Number(distance.replace(',', '.'))
    const realizedKm = actualKm.trim() ? Number(actualKm.replace(',', '.')) : null
    if (!date || !title.trim() || !Number.isFinite(plannedKm) || plannedKm <= 0 || plannedKm > 100) {
      setError('Vérifie la date, le titre et la distance prévue (0 à 100 km).')
      return
    }
    if (realizedKm !== null && (!Number.isFinite(realizedKm) || realizedKm < 0 || realizedKm > 100)) {
      setError('La distance réalisée doit être comprise entre 0 et 100 km.')
      return
    }
    const effort = rpe === '' ? null : Number(rpe)
    if (effort !== null && (!Number.isInteger(effort) || effort < 1 || effort > 10)) {
      setError('Le ressenti doit être compris entre 1 et 10.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave(session.id, {
        status,
        override_date: date === session.date ? null : date,
        override_title: title.trim() === session.title ? null : title.trim(),
        override_details: details.trim() === session.details ? null : details.trim(),
        override_pace: pace.trim() === session.pace ? null : pace.trim(),
        override_distance_km: plannedKm === session.distanceKm ? null : plannedKm,
        actual_distance_km: realizedKm,
        actual_pace: clean(actualPace),
        rpe: effort,
        notes: clean(notes),
      })
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Enregistrement impossible. Réessaie.')
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="space-y-5 pb-2">
      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4">
        <p className="text-[11px] uppercase tracking-[0.15em] text-emerald-400/85">Séance prévue</p>
        <p className="text-lg font-semibold tracking-tight mt-1">{progress?.override_title ?? session.title}</p>
        <p className="text-xs text-white/45 mt-1 capitalize">{formatDay(progress?.override_date ?? session.date)} · {progress?.override_distance_km ?? session.distanceKm} km</p>
        <p className="text-sm text-white/70 leading-relaxed mt-3">{progress?.override_details ?? session.details}</p>
        <div className="flex flex-wrap gap-2 mt-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs text-white/75"><Target className="h-3.5 w-3.5" />{progress?.override_pace ?? session.pace}</span>
          {session.recovery && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3 py-1.5 text-xs text-white/75"><TimerReset className="h-3.5 w-3.5" />{session.recovery}</span>}
        </div>
      </div>

      <fieldset>
        <legend className={LABEL}>Statut de la séance</legend>
        <div className="grid grid-cols-3 gap-2">
          {([
            ['planned', 'À faire'],
            ['completed', 'Terminée'],
            ['skipped', 'Ignorée'],
          ] as const).map(([value, label]) => (
            <button type="button" key={value} onClick={() => setStatus(value)} aria-pressed={status === value}
              className={'min-h-12 rounded-2xl border text-sm font-medium transition-colors ' + (status === value ? 'bg-white text-black border-white' : 'bg-white/[0.035] text-white/55 border-white/[0.09] hover:text-white')}>
              {value === 'completed' && status === value ? <Check className="inline h-4 w-4 mr-1" /> : null}{label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div><label htmlFor="run-km" className={LABEL}>Distance réalisée (km)</label><input id="run-km" className={INPUT} type="number" step="0.01" min="0" max="100" placeholder="Ex. 10.5" value={actualKm} onChange={event => setActualKm(event.target.value)} /></div>
        <div><label htmlFor="run-pace" className={LABEL}>Allure réelle</label><input id="run-pace" className={INPUT} placeholder="Ex. 4:48/km" maxLength={80} value={actualPace} onChange={event => setActualPace(event.target.value)} /></div>
      </div>
      <div><label htmlFor="run-rpe" className={LABEL}>Ressenti de l’effort · RPE</label>
        <select id="run-rpe" value={rpe} onChange={event => setRpe(event.target.value)} className={INPUT}>
          <option value="" className="bg-[#17181a]">Non renseigné</option>
          {Array.from({ length: 10 }, (_, index) => index + 1).map(n => <option key={n} value={n} className="bg-[#17181a]">{n}/10 {n <= 3 ? '· facile' : n <= 6 ? '· modéré' : n <= 8 ? '· difficile' : '· très difficile'}</option>)}
        </select>
      </div>
      <div><label htmlFor="run-notes" className={LABEL}>Notes et sensations</label>
        <textarea id="run-notes" rows={3} className={INPUT + ' resize-y'} maxLength={3000} placeholder="Comment ça s’est passé ? Jambes, cardio, météo…" value={notes} onChange={event => setNotes(event.target.value)} />
      </div>

      <div className="border-t border-white/[0.07] pt-4">
        <button type="button" onClick={() => setEditPlan(value => !value)} aria-expanded={editPlan}
          className="flex w-full items-center justify-between rounded-xl text-sm font-medium text-white/70 hover:text-white py-2">
          <span className="inline-flex items-center gap-2"><PencilLine className="h-4 w-4" /> Modifier la séance prévue</span>
          <span className="text-white/35">{editPlan ? 'Masquer −' : 'Afficher +'}</span>
        </button>
        {editPlan && <div className="space-y-3 pt-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label htmlFor="run-date" className={LABEL}><CalendarDays className="inline w-3.5 h-3.5 mr-1" />Date</label><input id="run-date" className={INPUT} type="date" required value={date} onChange={e => setDate(e.target.value)} /></div>
            <div><label htmlFor="run-distance" className={LABEL}>Distance prévue</label><input id="run-distance" className={INPUT} type="number" step="0.01" min="0.01" max="100" required value={distance} onChange={e => setDistance(e.target.value)} /></div>
          </div>
          <div><label htmlFor="run-title" className={LABEL}>Titre</label><input id="run-title" className={INPUT} required maxLength={140} value={title} onChange={e => setTitle(e.target.value)} /></div>
          <div><label htmlFor="run-target" className={LABEL}><Clock3 className="inline w-3.5 h-3.5 mr-1" />Allure cible</label><input id="run-target" className={INPUT} maxLength={80} value={pace} onChange={e => setPace(e.target.value)} /></div>
          <div><label htmlFor="run-details" className={LABEL}>Consignes</label><textarea id="run-details" className={INPUT + ' resize-y'} rows={4} maxLength={3000} value={details} onChange={e => setDetails(e.target.value)} /></div>
          <button type="button" onClick={resetPlan} className="inline-flex items-center gap-2 text-sm text-white/50 hover:text-white"><RotateCcw className="h-4 w-4" /> Réinitialiser le plan initial</button>
        </div>}
      </div>

      {error && <p role="alert" className="rounded-2xl border border-red-400/20 bg-red-400/[0.08] p-3 text-sm text-red-200">{error}</p>}
      <button type="submit" disabled={saving} className="flex w-full items-center justify-center gap-2 min-h-13 rounded-2xl bg-emerald-400 text-[#07120d] font-semibold transition-colors hover:bg-emerald-300 disabled:opacity-50">
        <Save className="h-4 w-4" />{saving ? 'Enregistrement…' : 'Enregistrer la séance'}
      </button>
    </form>
  )
}
