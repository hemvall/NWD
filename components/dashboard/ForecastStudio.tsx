'use client'

import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertCircle, ArrowRight, CalendarDays, Check, ChevronDown, PiggyBank, Save, Target, TrendingUp } from 'lucide-react'
import { useForecastSettings } from '@/hooks/useForecastSettings'
import ForecastAllocationDonut from '@/components/dashboard/ForecastAllocationDonut'
import {
  cleanForecastSettings, DEFAULT_FORECAST, forecastTimeline, milestoneLevels, monthToLabel, normalizedShares, projectForecast,
  type ForecastSettings, type ForecastStart, type ScenarioKey, type ForecastPoint,
} from '@/lib/forecast'
import { formatCurrency } from '@/lib/utils'

type Props = { initial: ForecastStart; goalAmount?: number; isLoading: boolean }
type View = 'monthly' | 'yearly'
const MONEY = (value: number) => formatCurrency(Math.round(value))
const SCENARIOS: { id: ScenarioKey; label: string; color: string }[] = [
  { id: 'prudent', label: 'Prudent', color: '#b0b9b6' },
  { id: 'central', label: 'Central', color: '#44dba3' },
  { id: 'dynamic', label: 'Dynamique', color: '#a48bf3' },
]
const MONTHS = [6, 12, 24] as const
const YEARS = [5, 10, 20, 30] as const

function NumberField({ label, value, onChange, suffix = '€', max = 1000000, min = 0, step = 1 }: {
  label: string; value: number; onChange: (value: number) => void; suffix?: string;
  max?: number; min?: number; step?: number
}) {
  return <label className="block min-w-0">
    <span className="block text-xs text-white/55 mb-2">{label}</span>
    <span className="flex items-center rounded-2xl border border-white/[0.10] bg-white/[0.045] h-12 focus-within:border-emerald-300/50 transition-colors">
      <input type="number" inputMode="decimal" min={min} max={max} step={step} value={value}
        onChange={event => onChange(event.target.value === '' ? 0 : Number(event.target.value))}
        className="min-w-0 flex-1 w-full h-full bg-transparent px-3 text-white tabular-nums text-base outline-none"/>
      <span className="pr-3 shrink-0 text-xs text-white/35">{suffix}</span>
    </span>
  </label>
}

function Summary({ label, value, note, accent = false }: { label: string; value: string; note: string; accent?: boolean }) {
  return <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.035] p-4 min-w-0">
    <p className="text-[11px] text-white/45">{label}</p>
    <p className={'text-lg sm:text-xl font-semibold tracking-[-0.035em] tabular-nums mt-2 break-words ' +
      (accent ? 'text-emerald-300' : 'text-white')}>{value}</p>
    <p className="text-[11px] text-white/30 mt-1.5 leading-snug">{note}</p>
  </div>
}

function monthLabel(point: ForecastPoint, now: Date) {
  return new Date(now.getFullYear(), now.getMonth() + point.month, 1)
    .toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
}
function longMonthLabel(point: ForecastPoint, now: Date) {
  return new Date(now.getFullYear(), now.getMonth() + point.month, 1)
    .toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}

export default function ForecastStudio({ initial, goalAmount, isLoading: portfolioLoading }: Props) {
  const { settings, save, isLoading: settingsLoading, error: settingsError } = useForecastSettings()
  const [form, setForm] = useState<ForecastSettings>(DEFAULT_FORECAST)
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [advanced, setAdvanced] = useState(false)
  const [view, setView] = useState<View>('monthly')
  const [months, setMonths] = useState<6 | 12 | 24>(12)
  const [years, setYears] = useState<5 | 10 | 20 | 30>(10)
  const [scenario, setScenario] = useState<ScenarioKey>('central')
  const [realValue, setRealValue] = useState(false)
  const [showRows, setShowRows] = useState(false)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!settingsLoading) { setForm(settings); setDirty(false) }
  }, [settingsLoading, settings])

  const s = useMemo(() => cleanForecastSettings(form), [form])
  const start = useMemo(() => ({
    netWorth: Number.isFinite(initial.netWorth) ? initial.netWorth : 0,
    stocks: Math.max(0, initial.stocks),
    crypto: Math.max(0, initial.crypto),
    cash: Math.max(0, initial.cash),
  }), [initial.netWorth, initial.stocks, initial.crypto, initial.cash])

  const horizon = view === 'monthly' ? months : years * 12
  const simulatedSettings = useMemo(() => ({
    ...s,
    horizonYears: Math.max(years, Math.ceil(months / 12)),
    goalAmount: s.goalAmount || goalAmount || 0,
  }), [s, years, months, goalAmount])
  const results = useMemo(() => ({
    prudent: projectForecast(start, simulatedSettings, 'prudent'),
    central: projectForecast(start, simulatedSettings, 'central'),
    dynamic: projectForecast(start, simulatedSettings, 'dynamic'),
  }), [start, simulatedSettings])
  const selected = results[scenario]
  const end = selected.points[horizon]
  const difference = end.nominal - start.netWorth
  const gain = difference - end.contributed
  const capacity = s.salaryMonthly > 0 ? Math.max(0, s.salaryMonthly - s.expensesMonthly) : null
  const budgetExceeded = capacity !== null && s.savingsMonthly > capacity
  const target = s.goalAmount || goalAmount || milestoneLevels(s).find(value => value > start.netWorth) || 100000
  const selectedCrossing = selected.crossings[target] ?? null
  const now = useMemo(() => new Date(), [])
  const displayed = useMemo(() => {
    return forecastTimeline(results[scenario], view, view === 'monthly' ? months : years).map(row => ({
      label: view === 'monthly' ? monthLabel(row, now) : String(row.year),
      fullLabel: longMonthLabel(row, now),
      month: row.month,
      value: realValue ? row.real : row.nominal,
      contributions: row.contributed,
    }))
  }, [view, months, years, results, scenario, now, realValue])
  const effectiveShares = normalizedShares(s)
  const relevantMilestones = milestoneLevels({ ...s, goalAmount: target })
    .filter(level => level > start.netWorth)
    .slice(0, view === 'monthly' ? 3 : 6)

  function update<K extends keyof ForecastSettings>(key: K, value: ForecastSettings[K]) {
    setForm(previous => ({ ...previous, [key]: value }))
    setDirty(true)
    setMessage('')
  }
  async function persist() {
    setSaving(true); setMessage('')
    try { await save(s); setDirty(false); setMessage('Paramètres enregistrés') }
    catch (error) { setMessage(error instanceof Error ? error.message : 'Sauvegarde impossible') }
    finally { setSaving(false) }
  }
  if (portfolioLoading || settingsLoading) {
    return <section aria-label="Chargement des projections" className="finance-surface p-6 space-y-4">
      <div className="nwd-skeleton w-48 h-6 rounded-xl"/><div className="nwd-skeleton h-32 rounded-2xl"/>
      <div className="nwd-skeleton h-64 rounded-2xl"/>
    </section>
  }

  return <div className="space-y-5">
    <section className="finance-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-[11px] uppercase tracking-[0.17em] text-white/40">Mon budget</p>
        <span className={'text-[11px] ' + (dirty ? 'text-amber-300' : 'text-white/30')}>
          {dirty ? 'Non enregistré' : 'Profil sauvegardé'}
        </span>
      </div>
      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">Quelle somme peux-tu mettre de côté ?</h2>
      <p className="text-xs text-white/40 mt-2 mb-6 leading-relaxed">
        Renseigne ton salaire, tes dépenses et ton épargne prévue. Les courbes se mettent à jour immédiatement.
      </p>
      {settingsError && <p role="alert" className="text-rose-300 text-xs mb-3">{settingsError.message}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <NumberField label="Salaire net / mois" value={form.salaryMonthly} onChange={v => update('salaryMonthly', v)} />
        <NumberField label="Dépenses / mois" value={form.expensesMonthly} onChange={v => update('expensesMonthly', v)} />
        <div className="col-span-2 sm:col-span-1">
          <NumberField label="Épargne / mois" value={form.savingsMonthly} onChange={v => update('savingsMonthly', v)} />
        </div>
      </div>
      {budgetExceeded && <div role="status" className="mt-4 flex gap-2 text-xs text-amber-300 bg-amber-300/[0.055] border border-amber-300/10 rounded-xl px-3 py-3">
        <AlertCircle className="h-4 w-4 shrink-0" />
        L’épargne prévue dépasse le montant disponible ({MONEY(capacity ?? 0)}/mois).
        La simulation utilise le budget réellement disponible.
      </div>}
      {capacity !== null && !budgetExceeded && <p className="mt-4 text-xs text-white/45 flex items-center gap-2">
        <PiggyBank className="w-4 h-4 text-emerald-300"/>
        Capacité estimée : <strong className="text-white font-medium">{MONEY(capacity)}/mois</strong>
      </p>}
      <details className="mt-5 border-t border-white/[0.07] pt-4" open={advanced} onToggle={event => setAdvanced(event.currentTarget.open)}>
        <summary className="cursor-pointer text-sm text-white/55 hover:text-white flex items-center gap-2 select-none list-none">
          <ChevronDown className={'w-4 h-4 transition-transform ' + (advanced ? 'rotate-180' : '')}/>
          Options avancées (facultatif)
        </summary>
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <NumberField label="Objectif" value={form.goalAmount} onChange={v => update('goalAmount',v)} max={1000000000}/>
            <NumberField label="Salaire : hausse / an" value={form.salaryGrowthPct} onChange={v => update('salaryGrowthPct',v)} suffix="%" min={-20} max={40} step={0.5}/>
            <NumberField label="Dépenses : hausse / an" value={form.expenseGrowthPct} onChange={v => update('expenseGrowthPct',v)} suffix="%" min={-20} max={40} step={0.5}/>
            <NumberField label="Épargne : hausse / an" value={form.savingsGrowthPct} onChange={v => update('savingsGrowthPct',v)} suffix="%" min={-20} max={40} step={0.5}/>
            <NumberField label="Inflation / an" value={form.inflationPct} onChange={v => update('inflationPct',v)} suffix="%" min={-5} max={25} step={0.5}/>
          </div>
          <div>
            <p className="text-sm font-medium mb-3">Répartition des nouveaux versements</p>
            <div className="grid grid-cols-3 gap-2">
              <NumberField label="Bourse" value={form.stocksSharePct} onChange={v => update('stocksSharePct',v)} suffix="%" max={100}/>
              <NumberField label="Crypto" value={form.cryptoSharePct} onChange={v => update('cryptoSharePct',v)} suffix="%" max={100}/>
              <NumberField label="Épargne" value={form.cashSharePct} onChange={v => update('cashSharePct',v)} suffix="%" max={100}/>
            </div>
            <p className="text-[11px] text-white/35 mt-2">
              Répartition effective : {Math.round(effectiveShares.stocks * 100)} % bourse, {Math.round(effectiveShares.crypto * 100)} % crypto, {Math.round(effectiveShares.cash * 100)} % épargne.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <NumberField label="Bourse / an" value={form.stocksReturnPct} onChange={v => update('stocksReturnPct',v)} suffix="%" min={-50} max={50} step={0.5}/>
            <NumberField label="Crypto / an" value={form.cryptoReturnPct} onChange={v => update('cryptoReturnPct',v)} suffix="%" min={-80} max={100} step={0.5}/>
            <NumberField label="Épargne / an" value={form.cashReturnPct} onChange={v => update('cashReturnPct',v)} suffix="%" min={-20} max={20} step={0.5}/>
          </div>
        </div>
      </details>
      <div className="flex items-center gap-3 mt-6 flex-wrap">
        <button type="button" disabled={saving} onClick={() => void persist()}
          className="rounded-full bg-white text-black py-3 px-5 text-sm font-semibold hover:bg-white/85 inline-flex gap-2 items-center disabled:opacity-50">
          {saving ? 'Enregistrement…' : <><Save className="w-4 h-4"/> Enregistrer</>}
        </button>
        {message && <span role="status" className="text-xs text-emerald-300">{message}</span>}
      </div>
    </section>

    <section className="finance-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-2 flex-wrap mb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.17em] text-white/40">Prévoir le futur</p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mt-1">Mon patrimoine à venir</h2>
        </div>
        <div role="group" aria-label="Échelle des projections"
          className="flex rounded-full bg-white/[0.05] border border-white/[0.09] p-1">
          {([['monthly','Mois par mois'],['yearly','Année par année']] as const).map(([id,label]) =>
            <button type="button" key={id} onClick={() => {setView(id);setShowRows(false)}} aria-pressed={view===id}
              className={'text-[11px] sm:text-xs rounded-full py-2 px-3 sm:px-4 transition-colors ' +
                (view===id ? 'bg-white text-black font-semibold' : 'text-white/55 hover:text-white')}>
              {label}
            </button>)}
        </div>
      </div>
      <div className="flex gap-2 items-center flex-wrap mb-5">
        <span className="text-xs text-white/45 mr-1">Afficher</span>
        {(view === 'monthly' ? MONTHS : YEARS).map(n =>
          <button type="button" key={n} onClick={() => view==='monthly' ? setMonths(n as 6|12|24) : setYears(n as 5|10|20|30)}
            aria-pressed={view === 'monthly' ? months===n : years===n}
            className={'rounded-full border px-3 py-1.5 text-xs transition-colors ' +
              ((view==='monthly'? months===n : years===n) ? 'border-emerald-300/40 bg-emerald-400/10 text-emerald-300' :
              'border-white/[0.08] text-white/45 hover:text-white')}>
            {view==='monthly' ? n+' mois' : n+' ans'}
          </button>)}
      </div>
      <motion.div key={view + horizon} initial={reduceMotion ? false : {opacity:0,y:8}} animate={{opacity:1,y:0}}
        transition={{duration:0.22}} className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <Summary label={'Patrimoine dans ' + (view==='monthly'?months+' mois':years+' ans')}
            value={MONEY(realValue?end.real:end.nominal)} note="Valeur estimée" accent/>
          <Summary label="Épargne ajoutée" value={MONEY(end.contributed)} note="Versements cumulés"/>
          <div className="col-span-2 sm:col-span-1"><Summary label="Évolution hors versements" value={(gain>=0?'+':'')+MONEY(gain)} note="Gains ou pertes estimés"/></div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div role="group" aria-label="Hypothèse de marché" className="flex gap-1 rounded-full bg-white/[0.04] border border-white/[0.07] p-1 self-start">
            {SCENARIOS.map(item => <button type="button" key={item.id} onClick={()=>setScenario(item.id)} aria-pressed={scenario===item.id}
              className={'text-xs rounded-full px-3 py-2 transition-colors '+
                (scenario===item.id ? 'bg-white text-black font-medium' : 'text-white/45 hover:text-white')}>
              {item.label}</button>)}
          </div>
          <label className="text-[11px] flex items-center gap-2 text-white/45 cursor-pointer">
            <input type="checkbox" checked={realValue} onChange={e=>setRealValue(e.target.checked)} className="accent-emerald-400"/>
            Valeur corrigée de l’inflation
          </label>
        </div>
        <div className="h-[235px] sm:h-[295px] w-full" aria-label={'Courbe de projection ' + (view==='monthly'?'mensuelle':'annuelle')}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={displayed} margin={{top:10,left:0,right:5,bottom:0}}>
              <defs><linearGradient id="nwd-forecast-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={SCENARIOS.find(x=>x.id===scenario)?.color} stopOpacity={0.26}/>
                <stop offset="100%" stopColor={SCENARIOS.find(x=>x.id===scenario)?.color} stopOpacity={0}/>
              </linearGradient></defs>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 7"/>
              <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd"
                tick={{fontSize:11,fill:'#777b80'}}/>
              <YAxis axisLine={false} tickLine={false} width={66}
                tick={{fontSize:11,fill:'#777b80'}} tickFormatter={value=>formatCurrency(Number(value),true)}/>
              <Tooltip content={({active,payload}) => {
                if(!active || !payload?.length) return null
                const row = payload[0].payload as (typeof displayed)[number]
                return <div className="rounded-2xl border border-white/15 bg-[#1a1b1e] p-3 shadow-2xl">
                  <p className="text-[11px] text-white/45">{row.fullLabel}</p>
                  <p className="font-semibold text-sm text-white mt-1">{MONEY(row.value)}</p>
                  <p className="text-[11px] text-white/40 mt-1">Versements : {MONEY(row.contributions)}</p>
                </div>
              }}/>
              <Area type="monotone" dataKey="value" stroke={SCENARIOS.find(x=>x.id===scenario)?.color}
                strokeWidth={2.8} dot={false} fill="url(#nwd-forecast-fill)" fillOpacity={1}
                activeDot={{r:5,stroke:'#101311',strokeWidth:2}}
                isAnimationActive={!reduceMotion} animationDuration={400}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <ForecastAllocationDonut
          point={end}
          horizonLabel={view === 'monthly' ? 'Dans ' + months + ' mois' : 'Dans ' + years + ' ans'}
          scenarioLabel={SCENARIOS.find(item => item.id === scenario)?.label ?? 'Central'}
          adjustedForInflation={realValue}
          inflationPct={s.inflationPct}
        />
        <button type="button" aria-expanded={showRows} onClick={()=>setShowRows(!showRows)}
          className="w-full flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.035] px-4 py-3.5 text-sm text-white/75 hover:text-white hover:bg-white/[0.055] transition-colors">
          <span className="flex items-center gap-2"><CalendarDays className="w-4 h-4 text-emerald-300"/>
            Détail {view==='monthly'?'de chaque mois':'de chaque année'}</span>
          <ChevronDown className={'w-4 h-4 transition-transform '+(showRows?'rotate-180':'')}/>
        </button>
        {showRows && <div className="max-h-[390px] overflow-y-auto rounded-2xl border border-white/[0.07] divide-y divide-white/[0.055]">
          {displayed.slice(1).map(row => <div key={row.month} className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-sm text-white/65 capitalize">{view==='monthly'?row.fullLabel:row.label}</span>
            <div className="text-right shrink-0">
              <p className="text-sm font-semibold tabular-nums text-white">{MONEY(row.value)}</p>
              <p className="text-[11px] text-white/35 mt-1">Dont {MONEY(row.contributions)} versés</p>
            </div>
          </div>)}
        </div>}
      </motion.div>
      <p className="mt-5 text-[11px] text-white/30 leading-relaxed">
        Estimation calculée à partir du patrimoine actuel et de tes hypothèses. Les rendements ne sont pas garantis.
        Les actifs hors placements et les dettes sont considérés constants ; frais, fiscalité et remboursements futurs ne sont pas simulés.
      </p>
    </section>

    <section className="finance-surface p-5 sm:p-7">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.17em] text-white/40">
        <Target className="w-4 h-4 text-emerald-300"/> Mes objectifs
      </div>
      <h2 className="text-xl font-semibold tracking-tight mt-2 mb-1">Prochains paliers</h2>
      <p className="text-xs text-white/40 mb-5">Dates indicatives calculées avec le scénario {SCENARIOS.find(x=>x.id===scenario)?.label.toLowerCase()}.</p>
      <div className="space-y-2">
        {(relevantMilestones.length ? relevantMilestones : [target]).map(level => {
          const crossing = selected.crossings[level] ?? null
          const inView = crossing !== null && crossing <= horizon
          const progress = Math.max(0,Math.min(100,start.netWorth/level*100))
          return <div key={level} className="rounded-2xl border border-white/[0.075] bg-white/[0.025] p-4 flex items-center gap-3">
            <span className="h-9 w-9 flex justify-center items-center rounded-xl bg-emerald-300/[0.09] text-emerald-300 shrink-0">
              {start.netWorth>=level ? <Check className="w-4 h-4"/> : <Target className="w-4 h-4"/>}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{MONEY(level)}</p>
              <p className="text-xs text-white/40 mt-1">
                {inView ? monthToLabel(crossing) : 'Après la période affichée ou non atteint'}
              </p>
            </div>
            <span className="text-xs text-white/50 shrink-0">{Math.round(progress)} %</span>
          </div>
        })}
      </div>
      {budgetExceeded && <p className="mt-4 text-xs text-amber-200/80">
        Conseil de budget : ajuste ton épargne ou tes dépenses pour rester dans ta capacité mensuelle.
      </p>}
      {s.savingsMonthly===0 && <p className="mt-4 text-xs text-white/50">
        Ajoute un montant d’épargne mensuel pour mesurer l’effet de tes versements sur les paliers.
      </p>}
      <button type="button" className="mt-5 text-sm flex items-center gap-2 text-emerald-300 hover:text-white transition-colors"
        onClick={()=>{setView('yearly');setYears(20);setShowRows(false)}}>
        Voir sur 20 ans <ArrowRight className="w-4 h-4"/>
      </button>
    </section>
  </div>
}
