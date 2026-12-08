'use client'

import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, BadgeCheck, CalendarDays, Check, ChevronDown, CircleAlert, Coins, Save, SlidersHorizontal, Sparkles, Target, TrendingUp, Wallet } from 'lucide-react'
import { useForecastSettings } from '@/hooks/useForecastSettings'
import {
  cleanForecastSettings, DEFAULT_FORECAST, milestoneLevels, monthToLabel, normalizedShares,
  projectForecast, suggestMonthlyContribution,
  type ForecastSettings, type ForecastStart, type ScenarioKey,
} from '@/lib/forecast'
import { formatCurrency } from '@/lib/utils'

type Props = { initial: ForecastStart; goalAmount?: number; isLoading: boolean }
const period = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const formatMoney = (value: number) => formatCurrency(Math.round(value))
const preset = [
  { id: 'prudent', label: 'Prudent', color: '#91a5a0', note: 'Rendements moins favorables' },
  { id: 'central', label: 'Central', color: '#39daa1', note: 'Hypothèses saisies' },
  { id: 'dynamic', label: 'Dynamique', color: '#a18af5', note: 'Rendements plus favorables' },
] as const

function NumberField({ label, value, onChange, suffix='€', min=0, max=1000000, step=1, hint }: {
  label: string; value: number; onChange: (value: number) => void; suffix?: string;
  min?: number; max?: number; step?: number; hint?: string
}) {
  return (
    <label className="block min-w-0">
      <span className="text-[12px] font-medium text-white/65">{label}</span>
      <span className="mt-1.5 flex items-center bg-white/[0.05] rounded-xl border border-white/[0.09] focus-within:border-emerald-400/40 overflow-hidden h-12">
        <input type="number" inputMode="decimal" min={min} max={max} step={step} value={value}
          onChange={e => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
          className="min-w-0 flex-1 w-full h-full bg-transparent text-white outline-none px-3 text-base tabular-nums" />
        <span className="text-white/35 text-xs pr-3 shrink-0">{suffix}</span>
      </span>
      {hint && <span className="block text-[11px] text-white/35 mt-1.5">{hint}</span>}
    </label>
  )
}
function Stat({ label, value, hint, color='text-white' }: {label:string;value:string;hint?:string;color?:string}) {
  return <div className="rounded-[20px] border border-white/[0.085] bg-white/[0.035] p-4 min-w-0">
    <p className="text-xs text-white/45">{label}</p>
    <p className={'text-xl sm:text-2xl tabular-nums tracking-tight font-semibold mt-2 break-words '+color}>{value}</p>
    {hint && <p className="text-[11px] text-white/30 mt-1.5 leading-relaxed">{hint}</p>}
  </div>
}
function Advise({ title, body, icon: Icon }: { title:string;body:string;icon:typeof Wallet }) {
  return <div className="flex items-start gap-3 p-4 rounded-2xl bg-white/[0.035] border border-white/[0.065]">
    <div className="h-9 w-9 shrink-0 rounded-xl bg-emerald-300/[0.10] text-emerald-300 flex items-center justify-center">
      <Icon className="h-4 w-4"/>
    </div>
    <div><p className="font-medium text-sm">{title}</p><p className="text-xs leading-relaxed text-white/45 mt-1">{body}</p></div>
  </div>
}
export default function ForecastStudio({ initial, goalAmount, isLoading: portfolioLoading }: Props) {
  const { settings, save, isLoading: settingsLoading, error: settingsError } = useForecastSettings()
  const [form, setForm] = useState<ForecastSettings>(DEFAULT_FORECAST)
  const [scenario, setScenario] = useState<ScenarioKey>('central')
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [advanced, setAdvanced] = useState(false)
  const [inflationAdjusted, setInflationAdjusted] = useState(false)

  useEffect(() => {
    if (!settingsLoading) { setForm(settings); setDirty(false) }
  }, [settingsLoading, settings])
  const s = useMemo(() => cleanForecastSettings(form), [form])
  const start = useMemo(() => ({
    netWorth: Number.isFinite(initial.netWorth) ? initial.netWorth : 0,
    stocks: Math.max(0, initial.stocks), crypto: Math.max(0,initial.crypto), cash: Math.max(0,initial.cash),
  }),[initial.netWorth, initial.stocks, initial.crypto, initial.cash])
  const target = s.goalAmount || goalAmount || milestoneLevels(s).find(level => level > start.netWorth) || 100000
  const simulatedSettings = useMemo(() => ({ ...s, goalAmount: target }), [s, target])
  const scenarios = useMemo(() => ({
    prudent: projectForecast(start, simulatedSettings, 'prudent'),
    central: projectForecast(start, simulatedSettings, 'central'),
    dynamic: projectForecast(start, simulatedSettings, 'dynamic'),
  }), [start,simulatedSettings])
  const current = scenarios[scenario]
  const requiredMonthly = useMemo(() => suggestMonthlyContribution(start, simulatedSettings, target), [start,simulatedSettings,target])
  const shares = normalizedShares(s)
  const grossDisposable = Math.max(0, s.salaryMonthly - s.expensesMonthly)
  const overBudget = s.salaryMonthly > 0 && s.savingsMonthly > grossDisposable
  const baselineMonths = scenarios.central.crossings[target] ?? null
  const expected = current.final
  const chartData = scenarios.central.yearly.map((point,i) => ({
    year: String(point.year),
    prudent: inflationAdjusted ? scenarios.prudent.yearly[i].real : scenarios.prudent.yearly[i].nominal,
    central: inflationAdjusted ? point.real : point.nominal,
    dynamic: inflationAdjusted ? scenarios.dynamic.yearly[i].real : scenarios.dynamic.yearly[i].nominal,
  }))
  function change<K extends keyof ForecastSettings>(key: K, value: ForecastSettings[K]) {
    setForm(prev => ({ ...prev, [key]: value }))
    setDirty(true)
    setSaveMessage('')
  }
  async function persist() {
    setSaving(true); setSaveMessage('')
    try { await save(s); setDirty(false); setSaveMessage('Profil enregistré sur ton compte') }
    catch (e) { setSaveMessage(e instanceof Error ? e.message : 'Sauvegarde impossible') }
    finally { setSaving(false) }
  }
  const incomeKnown = s.salaryMonthly > 0
  const advice: {title:string;body:string;icon:typeof Wallet}[] = []
  if (!incomeKnown) advice.push({
    title: 'Renseigne ton salaire net mensuel', icon:Wallet,
    body: 'Tu pourras vérifier si ton objectif d’épargne est compatible avec ton budget. Pour l’instant, la simulation utilise directement le montant d’épargne indiqué.',
  })
  if (!s.savingsMonthly) advice.push({
    title: 'Fixe un versement mensuel', icon:Coins,
    body: 'Le simulateur peut intégrer une épargne automatique chaque mois. Même un petit montant modifie la date des prochains paliers.',
  })
  if (overBudget) advice.push({
    title: 'Attention à la capacité d’épargne', icon:CircleAlert,
    body: 'Le montant prévu dépasse le salaire moins les dépenses. Le simulateur plafonne les versements au montant disponible, il ne projette pas un budget négatif.',
  })
  if (incomeKnown && !overBudget && s.savingsMonthly > 0) advice.push({
    title: 'Ton taux d’épargne prévu', icon:BadgeCheck,
    body: (s.savingsMonthly / s.salaryMonthly * 100).toLocaleString('fr-FR',{maximumFractionDigits:1})+
      ' % du salaire mensuel, soit '+formatMoney(s.savingsMonthly*12)+' par an avant éventuelles augmentations.',
  })
  if (s.expensesMonthly > 0 && start.cash < s.expensesMonthly*3) advice.push({
    title: 'Vérifie ta réserve de liquidités', icon:Wallet,
    body: 'Tes montants d’épargne liquide déclarés représentent moins de trois mois de dépenses. Vérifie la disponibilité de ton épargne avant de prévoir un scénario exigeant.',
  })
  if (baselineMonths === null && s.savingsMonthly > 0) advice.push({
    title: 'Ton objectif est au-delà de l’horizon', icon:Target,
    body: requiredMonthly === null ?
      'À revenus et dépenses inchangés, augmenter seulement le montant prévu ne permet pas de franchir ce palier sur cette période.' :
      'Le modèle estime qu’environ '+formatMoney(requiredMonthly)+'/mois seraient nécessaires sur cet horizon, avec les hypothèses centrales.',
  })
  if (baselineMonths !== null && baselineMonths > 0) advice.push({
    title: 'Prochain cap à '+formatMoney(target), icon:CalendarDays,
    body: 'Dans le scénario central, franchissement estimé en '+monthToLabel(baselineMonths)+'. Ce n’est pas une garantie : les marchés et les dépenses réelles peuvent différer.',
  })
  if (advice.length < 3) advice.push({
    title: 'Teste plusieurs scénarios', icon:TrendingUp,
    body: 'Compare le scénario prudent et le scénario dynamique avant de prendre une décision. Les taux sont des hypothèses modifiables, pas des prédictions de marché.',
  })

  if (portfolioLoading || settingsLoading) {
    return <div className="h-80 rounded-3xl bg-white/[0.035] animate-pulse border border-white/10" />
  }
  return <div className="space-y-5">
    <section className="finance-surface p-5 sm:p-7">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex gap-2 items-center text-xs uppercase tracking-[0.16em] text-white/40">
          <SlidersHorizontal className="h-4 w-4 text-emerald-300" /> Profil de projection
        </div>
        <span className={'text-[11px] '+(dirty ? 'text-amber-300' : 'text-white/30')}>{dirty ? 'Modifications non enregistrées' : 'Synchronisé avec ton compte'}</span>
      </div>
      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-1">Ton revenu, ton rythme.</h2>
      <p className="text-xs sm:text-sm text-white/40 leading-relaxed mb-6">Renseigne tes montants mensuels : la simulation est recalculée immédiatement. Enregistre ton profil pour le retrouver sur mobile.</p>
      {settingsError && <p role="alert" className="text-xs text-rose-300 mb-4">Profil non chargé : {settingsError.message}</p>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <NumberField label="Salaire net mensuel" value={form.salaryMonthly} onChange={v=>change('salaryMonthly',v)} hint="Après impôts"/>
        <NumberField label="Dépenses mensuelles" value={form.expensesMonthly} onChange={v=>change('expensesMonthly',v)} hint="Vie courante et charges"/>
        <NumberField label="Épargne souhaitée / mois" value={form.savingsMonthly} onChange={v=>change('savingsMonthly',v)} hint="Versements projetés"/>
        <NumberField label="Objectif de patrimoine" value={form.goalAmount} onChange={v=>change('goalAmount',v)} hint={goalAmount ? 'Objectif existant : '+formatMoney(goalAmount) : '0 = prochain palier automatique'} max={1000000000}/>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.035] border border-white/[0.055] px-4 py-3 mt-4">
        <div><p className="text-[11px] text-white/40">{incomeKnown ? 'Capacité d’épargne estimée' : 'Épargne annuelle planifiée'}</p>
          <p className="text-lg font-semibold tabular-nums mt-0.5">{formatMoney(incomeKnown ? grossDisposable : s.savingsMonthly*12)}<span className="text-xs text-white/30 font-normal">{incomeKnown ? ' / mois' : ' / an'}</span></p>
        </div>
        {overBudget && <span className="text-xs text-amber-300 max-w-[135px]">Objectif supérieur au budget disponible</span>}
      </div>
      <button type="button" onClick={()=>setAdvanced(!advanced)} aria-expanded={advanced}
        className="flex items-center gap-2 text-sm text-white/65 hover:text-white mt-5 mb-1">
        <ChevronDown className={'h-4 w-4 transition-transform '+(advanced ? 'rotate-180' : '')} />
        Hypothèses avancées : rendements, répartition, inflation
      </button>
      {advanced && <div className="space-y-5 pt-4 border-t border-white/[0.075] mt-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <NumberField label="Hausse du salaire" value={form.salaryGrowthPct} onChange={v=>change('salaryGrowthPct',v)} suffix="% / an" min={-20} max={40} step={0.5}/>
          <NumberField label="Hausse des dépenses" value={form.expenseGrowthPct} onChange={v=>change('expenseGrowthPct',v)} suffix="% / an" min={-20} max={40} step={0.5}/>
          <NumberField label="Hausse de l’épargne" value={form.savingsGrowthPct} onChange={v=>change('savingsGrowthPct',v)} suffix="% / an" min={-20} max={40} step={0.5}/>
        </div>
        <div>
          <p className="text-sm font-medium mb-3">Répartition des nouveaux versements</p>
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <NumberField label="Bourse" value={form.stocksSharePct} onChange={v=>change('stocksSharePct',v)} suffix="%" max={100}/>
            <NumberField label="Crypto" value={form.cryptoSharePct} onChange={v=>change('cryptoSharePct',v)} suffix="%" max={100}/>
            <NumberField label="Épargne" value={form.cashSharePct} onChange={v=>change('cashSharePct',v)} suffix="%" max={100}/>
          </div>
          <p className="text-[11px] text-white/35 mt-2">Répartition effective : Bourse {Math.round(shares.stocks*100)} %, crypto {Math.round(shares.crypto*100)} %, épargne {Math.round(shares.cash*100)} %. Les pourcentages sont normalisés.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <NumberField label="Bourse · rendement" value={form.stocksReturnPct} onChange={v=>change('stocksReturnPct',v)} suffix="%/an" min={-50} max={50} step={0.5}/>
          <NumberField label="Crypto · rendement" value={form.cryptoReturnPct} onChange={v=>change('cryptoReturnPct',v)} suffix="%/an" min={-80} max={100} step={1}/>
          <NumberField label="Épargne · rendement" value={form.cashReturnPct} onChange={v=>change('cashReturnPct',v)} suffix="%/an" min={-20} max={20} step={0.5}/>
          <NumberField label="Inflation" value={form.inflationPct} onChange={v=>change('inflationPct',v)} suffix="%/an" min={-5} max={25} step={0.5}/>
        </div>
        <p className="text-xs text-white/35 leading-relaxed">Ces taux sont des hypothèses ajustables. Les simulations n’incluent ni les impôts sur les plus-values, ni les frais, ni les remboursements futurs des crédits, ni une vente éventuelle d’actifs matériels.</p>
      </div>}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mt-6">
        <button type="button" onClick={()=>void persist()} disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-black py-3 px-5 text-sm font-semibold hover:bg-white/85 disabled:opacity-40 transition-colors">
          {saving ? <span className="animate-pulse">Enregistrement…</span> : <><Save className="h-4 w-4" /> Enregistrer le profil</>}
        </button>
        {saveMessage && <p role="status" className="text-xs text-emerald-300">{saveMessage}</p>}
      </div>
    </section>

    <section className="finance-surface p-5 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.17em] text-white/35">Explorer le futur</p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mt-1">Projection du patrimoine</h2>
        </div>
        <div className="flex gap-1 p-1 bg-white/[0.045] rounded-full border border-white/[0.07] max-w-full overflow-x-auto">
          {preset.map(p=><button type="button" key={p.id} onClick={()=>setScenario(p.id)} aria-pressed={scenario===p.id}
            className={'shrink-0 rounded-full px-3 py-2 text-xs font-medium transition-colors '+(scenario===p.id ? 'bg-white text-black' : 'text-white/45 hover:text-white')}>
            {p.label}
          </button>)}
        </div>
      </div>
      <div className="flex gap-3 items-center mb-5">
        <label htmlFor="forecast-horizon" className="text-xs text-white/45 whitespace-nowrap">Horizon</label>
        <input id="forecast-horizon" type="range" min="1" max="35" value={form.horizonYears} onChange={e=>change('horizonYears',Number(e.target.value))}
          className="accent-emerald-400 flex-1 min-w-0" />
        <span className="text-sm font-semibold tabular-nums whitespace-nowrap">{form.horizonYears} ans</span>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <Stat label="Patrimoine projeté" value={formatMoney(expected.nominal)} color="text-emerald-300" hint={preset.find(p=>p.id===scenario)?.note}/>
        <Stat label="En euros d’aujourd’hui" value={formatMoney(expected.real)} hint="Corrigé de l’inflation"/>
        <Stat label="Versements cumulés" value={formatMoney(expected.contributed)} hint="Après capacité budgétaire"/>
        <Stat label="Gain / perte modélisé" value={formatMoney(current.nominalGrowth)} color={current.nominalGrowth >= 0 ? 'text-emerald-300' : 'text-rose-300'} hint="Hors contributions et départ"/>
      </div>
      <div className="flex items-center justify-between gap-2 mt-7 mb-3">
        <p className="text-xs font-medium text-white/65">Trois trajectoires comparées</p>
        <label className="flex gap-2 items-center text-[11px] text-white/45 cursor-pointer">
          <input type="checkbox" checked={inflationAdjusted} onChange={e=>setInflationAdjusted(e.target.checked)} className="accent-emerald-400"/>
          Euros constants
        </label>
      </div>
      <div className="h-[265px] sm:h-[335px] w-full" aria-label="Courbe des trois scénarios de projection">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{top:10,left:0,right:10,bottom:0}}>
            <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} strokeDasharray="3 7"/>
            <XAxis dataKey="year" stroke="none" tickLine={false} tick={{fill:'#777b80',fontSize:11}} interval="preserveStartEnd"/>
            <YAxis stroke="none" tickLine={false} tick={{fill:'#777b80',fontSize:11}} tickFormatter={v=>formatCurrency(Number(v),true)} width={65}/>
            <Tooltip content={({active,payload,label})=> active && payload?.length ? <div className="bg-[#1b1c1e] text-white p-3 rounded-2xl border border-white/15 shadow-2xl">
              <p className="text-xs text-white/40 mb-2">{label}</p>{payload.map(item=><p key={String(item.dataKey)} className="text-xs mb-1">
                <span style={{color:item.color}}>●</span> {preset.find(x=>x.id===item.dataKey)?.label} : {formatMoney(Number(item.value))}
              </p>)}</div> : null }/>
            {preset.map(p=><Line key={p.id} type="monotone" dataKey={p.id} stroke={p.color} strokeWidth={scenario===p.id ? 3.2 : 1.65}
              strokeOpacity={scenario===p.id?1:0.45} dot={false} activeDot={{r:5}} animationDuration={550}/>)}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex justify-center gap-4 flex-wrap text-[11px] text-white/45">
        {preset.map(p=><button type="button" key={p.id} onClick={()=>setScenario(p.id)} className="inline-flex gap-1.5 items-center hover:text-white">
          <span className="h-2 w-2 rounded-full" style={{background:p.color}} /> {p.label}</button>)}
      </div>
      <div className="mt-7 border-t border-white/[0.07] pt-5">
        <p className="text-sm font-medium mb-4">Composition estimée à l’échéance</p>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Bourse" value={formatMoney(expected.stocks)}/>
          <Stat label="Crypto" value={formatMoney(expected.crypto)}/>
          <Stat label="Épargne" value={formatMoney(expected.cash)}/>
        </div>
        <p className="text-[11px] text-white/35 mt-3">Le patrimoine hors bourse, crypto et épargne, ainsi que les dettes existantes, restent constants dans ce modèle.</p>
      </div>
    </section>

    <section className="finance-surface p-5 sm:p-7">
      <div className="flex gap-2 items-center text-[11px] tracking-[0.17em] uppercase text-white/35 mb-2"><Target className="w-4 h-4 text-emerald-300"/> Objectifs</div>
      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">Tes prochains paliers</h2>
      <p className="text-xs text-white/40 leading-relaxed mt-2 mb-5">
        Dates estimées sur le scénario {preset.find(p=>p.id===scenario)?.label.toLowerCase()} (sans garantie de rendement).
      </p>
      <div className="space-y-2 max-h-[570px] overflow-y-auto pr-1">
        {milestoneLevels({...s,goalAmount:target}).map(level=>{
          const reached = start.netWorth >= level
          const crossing = current.crossings[level] ?? null
          const currentProgress = level > 0 ? Math.max(0,Math.min(100,start.netWorth/level*100)) : 100
          return <div key={level} className={'rounded-2xl border p-4 relative overflow-hidden '+(level===target?'bg-emerald-400/[0.07] border-emerald-300/20':'bg-white/[0.025] border-white/[0.065]')}>
            <div className="relative flex justify-between items-center gap-2">
              <div><p className="font-semibold text-sm">{formatMoney(level)} {level===target && <span className="text-emerald-300 text-[11px] font-normal ml-1">Objectif</span>}</p>
                <p className="text-[11px] text-white/40 mt-1">{monthToLabel(crossing)}</p></div>
              <span className={'text-xs tabular-nums '+(reached?'text-emerald-300':'text-white/45')}>{reached ? <Check className="w-5 h-5"/> : period.format(currentProgress)+' %'}</span>
            </div>
            <div className="h-1 rounded-full bg-white/[0.07] mt-3 overflow-hidden"><div className="h-full bg-emerald-300 rounded-full transition-all" style={{width:currentProgress+'%'}}/></div>
          </div>
        })}
      </div>
    </section>

    <section className="finance-surface p-5 sm:p-7">
      <div className="flex gap-2 items-center text-[11px] tracking-[0.17em] uppercase text-white/35 mb-2"><Sparkles className="h-4 w-4 text-emerald-300"/> Actions utiles</div>
      <h2 className="text-xl sm:text-2xl font-semibold tracking-tight mb-2">Recommandations personnalisées</h2>
      <p className="text-xs text-white/40 mb-5">Déduites de tes montants et des hypothèses choisies, sans recommandation d’achat de produits financiers.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {advice.slice(0,4).map((a,i)=><Advise key={i} {...a}/>)}
      </div>
      <div className="flex items-center justify-between gap-4 flex-wrap mt-5 p-4 rounded-2xl border border-white/[0.07] bg-white/[0.025]">
        <div><p className="text-sm font-medium">Et si tu épargnais 100 € de plus chaque mois ?</p>
          <p className="text-xs text-white/40 mt-1">Compare les paliers, sans modifier ton profil enregistré.</p></div>
        <button type="button" onClick={()=>change('savingsMonthly',s.savingsMonthly+100)} className="inline-flex items-center gap-2 text-sm font-semibold text-black bg-white rounded-full px-4 py-2.5 hover:bg-white/85">
          Tester +100 € <ArrowRight className="h-4 w-4"/>
        </button>
      </div>
      <p className="text-[11px] leading-relaxed text-white/30 mt-5">
        Simulation informative, non garantie. Hypothèses annuelles constantes hors progression choisie. Fiscalité, frais, versements exceptionnels et risques de pertes ne sont pas modélisés. Les décisions patrimoniales doivent tenir compte de ta situation.
      </p>
    </section>
  </div>
}
