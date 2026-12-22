'use client'

import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Bitcoin, ChevronDown, Landmark, Layers3, Pencil, Plus, Search, Trash2, TrendingUp, RefreshCw, Clock3 } from 'lucide-react'
import Header from '@/components/layout/Header'
import RecordMonthButton from '@/components/dashboard/RecordMonthButton'
import AssetDialog from '@/components/assets/AssetDialog'
import { usePortfolio } from '@/hooks/usePortfolio'
import { CATEGORY_LABELS, CATEGORY_ORDER } from '@/lib/portfolio'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { AssetCategory, AssetFormData } from '@/lib/types'
import type { PricedPosition } from '@/lib/portfolio'

type Filter = 'all' | 'stocks' | 'crypto' | 'cash' | 'other'
const FILTERS: { id: Filter; label: string; icon: typeof TrendingUp }[] = [
  { id: 'all', label: 'Tous', icon: Layers3 }, { id: 'stocks', label: 'Bourse', icon: TrendingUp },
  { id: 'crypto', label: 'Crypto', icon: Bitcoin }, { id: 'cash', label: 'Épargne', icon: Landmark },
  { id: 'other', label: 'Autres', icon: Layers3 },
]
const OTHER: AssetCategory[] = ['real_estate', 'retirement', 'collection', 'other']
const ICONS: Record<AssetCategory, typeof TrendingUp> = {
  cash:Landmark, stocks:TrendingUp, crypto:Bitcoin, real_estate:Layers3,
  retirement:Layers3, collection:Layers3, other:Layers3,
}
const COLORS: Record<AssetCategory,string> = {
  cash:'#53c3ce', stocks:'#3bd996', crypto:'#a18af5', real_estate:'#e5b16b',
  retirement:'#86bbdb', collection:'#e4a4b8', other:'#a5a5a5',
}

const precise = (n: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 10 }).format(n)
const money = (n: number) => new Intl.NumberFormat('fr-FR', { style:'currency', currency:'EUR', maximumFractionDigits:2 }).format(n)

export default function AssetsPage() {
  const {
    positions, totalAssets, categories, liabilities, netWorth, saveMonthlyRecord,
    isLoading, error, addAsset, updateAsset, deleteAsset,
    refreshQuotes, quoteLoading, quoteWarnings,
  } = usePortfolio()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [opened, setOpened] = useState<string|null>(null)
  const [dialog, setDialog] = useState(false)
  const [newCategory, setNewCategory] = useState<AssetCategory>('stocks')
  const [legacyBalance, setLegacyBalance] = useState<{ category: AssetCategory; value: number } | undefined>()
  const [editing, setEditing] = useState<PricedPosition|null>(null)
  const [deletePending, setDeletePending] = useState<string|null>(null)
  const [deleting, setDeleting] = useState(false)
  const [mutationError, setMutationError] = useState('')
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const category = params.get('category')
    if (category && FILTERS.some(f => f.id === category)) setFilter(category as Filter)
    if (params.get('add') === '1') {
      if (category === 'cash' || category === 'stocks' || category === 'crypto') setNewCategory(category)
      setDialog(true)
    }
  }, [])

  const matchCategory = (category: AssetCategory) =>
    filter === 'all' || (filter === 'other' ? OTHER.includes(category) : category === filter)
  const search = query.trim().toLocaleLowerCase('fr-FR')
  const groups = CATEGORY_ORDER
    .filter(category => matchCategory(category))
    .map(category => {
      const current = categories[category]
      const items = positions.filter(a => a.category === category && (a.name+' '+a.symbol+' '+(a.notes ?? '')).toLocaleLowerCase('fr-FR').includes(search))
      const remainder = !search ? current.remainder : 0
      return {category, current, items, remainder}
    }).filter(g => g.items.length > 0 || g.remainder > 0)
  const visibleTotal = groups.reduce((sum,g) => sum + g.items.reduce((s,a) => s+a.current_value,0) + g.remainder,0)

  function add(category?: AssetCategory) {
    setEditing(null); setLegacyBalance(undefined); setMutationError('')
    setNewCategory(category ?? (filter === 'cash' || filter === 'stocks' || filter === 'crypto' ? filter : 'stocks'))
    if (category) setFilter(category === 'stocks' || category === 'cash' || category === 'crypto' ? category : 'other')
    setDialog(true)
  }
  async function save(form: AssetFormData) {
    if (legacyBalance && Math.abs(categories[legacyBalance.category].remainder - legacyBalance.value) > 0.001) {
      throw new Error('Ce solde a changé. Ferme et rouvre le formulaire.')
    }
    if (editing) await updateAsset(editing.id, form)
    else await addAsset(form)
  }
  async function remove(id: string) {
    setDeleting(true); setMutationError('')
    try {
      const asset = positions.find(position => position.id === id)
      if (Number(asset?.allocated_value ?? 0) > 0) throw new Error('Ce placement reprend un ancien solde. Modifie son solde à 0 € pour éviter de réintroduire ce montant.')
      await deleteAsset(id); setDeletePending(null); setOpened(null)
    } catch (e) { setMutationError(e instanceof Error ? e.message : 'Suppression impossible') }
    finally { setDeleting(false) }
  }

  return (
    <>
      <Header title="Portefeuilles" />
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-7 lg:px-10 pt-5 pb-32 md:pb-12">
        <div className="flex items-start justify-between gap-3 mb-6">
          <div>
            <p className="text-[11px] tracking-[0.2em] uppercase text-white/35 mb-2">Mes placements</p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.06em]">Portefeuilles<span className="text-emerald-400">.</span></h1>
          </div>
          <button type="button" onClick={() => add()} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-black text-xs sm:text-sm font-semibold hover:bg-white/85 transition-colors shrink-0">
            <Plus className="w-4 h-4" /> Ajouter
          </button>
        </div>

        <section className="finance-surface p-5 sm:p-7 mb-6">
          <p className="text-sm text-white/50">Total des actifs du patrimoine</p>
          <p className="text-4xl sm:text-5xl tracking-[-0.065em] tabular-nums font-semibold mt-3">{isLoading ? <span className="nwd-skeleton inline-block align-middle w-[min(65vw,240px)] h-11 rounded-xl" role="status" aria-label="Chargement des actifs" /> : formatCurrency(totalAssets)}</p>
          <div className="h-px bg-white/[0.08] my-5" />
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs text-white/45">
            <p>{positions.length} placement{positions.length>1?'s':''} suivi{positions.length>1?'s':''}</p>
            <RecordMonthButton totalAssets={totalAssets} liabilities={liabilities} netWorth={netWorth} onSave={saveMonthlyRecord} disabled={isLoading || Boolean(error)}/>
          </div>
        </section>

        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-xs text-white/40">Cours indicatifs, actualisés automatiquement</p>
          <button type="button" onClick={() => void refreshQuotes()} disabled={quoteLoading}
            className="flex items-center gap-1.5 text-xs text-emerald-300 hover:text-white disabled:opacity-40">
            <RefreshCw className={'w-3.5 h-3.5 '+(quoteLoading ? 'animate-spin' : '')} /> Actualiser
          </button>
        </div>
        {quoteWarnings.length > 0 && <p className="text-xs text-amber-300/75 mb-3" role="status">{quoteWarnings.join(' · ')}. Dernière valeur connue affichée si disponible.</p>}

        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-3 no-scrollbar" role="group" aria-label="Filtrer par portefeuille">
          {FILTERS.map(({id,label,icon:Icon}) => <button type="button" key={id}
            onClick={() => {setFilter(id);setOpened(null);setDeletePending(null)}} aria-pressed={filter===id}
            className={'flex items-center shrink-0 gap-2 px-4 py-2.5 rounded-full text-sm transition-all border '+
              (filter===id ? 'bg-white text-black border-white' : 'bg-white/[0.04] text-white/55 border-white/[0.08] hover:border-white/25 hover:text-white')}>
            <Icon className="w-4 h-4" />{label}
          </button>)}
        </div>
        <label className="flex items-center gap-3 px-4 h-12 border border-white/[0.10] bg-white/[0.04] rounded-2xl mt-3 mb-6 focus-within:border-emerald-400/40 transition-colors">
          <Search className="w-4 h-4 text-white/35 shrink-0" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="ETF, action, crypto, compte..." aria-label="Rechercher un placement"
            className="w-full h-full bg-transparent outline-none text-sm text-white placeholder:text-white/25"/>
        </label>
        <div className="flex items-center justify-between gap-2 mb-4 px-1">
          <h2 className="text-lg font-semibold">Mes soldes et positions</h2>
          <span className="text-sm text-white/50 tabular-nums">{formatCurrency(visibleTotal)}</span>
        </div>
        {(error || mutationError) && <p role="alert" className="text-sm text-rose-300 mb-4">{mutationError || String(error)}</p>}
        {isLoading ? <div className="space-y-3">{[0,1,2].map(n => <div key={n} className="finance-surface p-5 flex items-center gap-3" aria-hidden="true">
            <div className="nwd-skeleton w-10 h-10 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2"><div className="nwd-skeleton w-32 h-3 rounded-full"/><div className="nwd-skeleton w-20 h-2.5 rounded-full"/></div>
            <div className="nwd-skeleton w-20 h-5 rounded-lg" />
          </div>)}</div> :
        groups.length === 0 ? <div className="finance-surface p-10 text-center">
          <p className="text-sm text-white/50">Aucune position pour cette recherche.</p>
          <button type="button" onClick={() => add()} className="mt-4 rounded-full bg-white text-black text-sm font-semibold px-5 py-3">Ajouter</button>
        </div> : <div className="space-y-5">
          {groups.map(({category,items,remainder,current}) => {
            const Icon = ICONS[category]
            return <section key={category} className="finance-surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.07]">
                <div className="flex gap-3 items-center min-w-0">
                  <div className="w-10 h-10 rounded-[14px] flex items-center justify-center" style={{backgroundColor:COLORS[category]+'18',color:COLORS[category]}}>
                    <Icon className="w-[19px] h-[19px]"/>
                  </div>
                  <div><h3 className="text-sm font-semibold">{CATEGORY_LABELS[category]}</h3>
                    <p className="text-xs text-white/35 mt-0.5">{items.length} position{items.length>1?'s':''}</p>
                  </div>
                </div>
                <span className="text-sm sm:text-base font-semibold tabular-nums">{formatCurrency(current.total)}</span>
              </div>
              <div className="divide-y divide-white/[0.065]">
                {remainder > 0 && <div className="px-5 py-4 flex items-center gap-3">
                  <div className="h-9 w-9 shrink-0 rounded-full bg-white/[0.035] border border-dashed border-white/15 flex items-center justify-center"><Layers3 className="w-4 h-4 text-white/35"/></div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-white/75">Solde historique</p>
                    <p className="text-xs text-white/35 mt-0.5">Ancien solde, modifiable</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold tabular-nums">{formatCurrency(remainder)}</p>
                    <button type="button" onClick={() => {setEditing(null); setNewCategory(category); setLegacyBalance({category,value:remainder}); setMutationError(''); setDialog(true)}} className="text-xs text-white/65 mt-1 hover:underline">Modifier</button>
                  </div>
                </div>}
                {items.map(asset => {
                  const isOpen = opened === asset.id
                  return <div key={asset.id}>
                    <div className="flex items-center">
                    <button type="button" onClick={() => {setOpened(isOpen?null:asset.id);setDeletePending(null)}} aria-expanded={isOpen}
                      className="flex flex-1 min-w-0 items-center gap-3 pl-5 pr-2 py-4 text-left hover:bg-white/[0.035] transition-colors min-h-[76px]">
                      <div className="h-9 w-9 shrink-0 rounded-full bg-white/[0.06] flex items-center justify-center text-sm font-semibold">{asset.name.charAt(0).toUpperCase() || '•'}</div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-sm truncate">{asset.name}</p>
                        <p className="text-[11px] text-white/35 mt-1 truncate">
                          {asset.pricing_mode === 'market'
                            ? (Number(asset.quantity ?? 0) > 0 ? asset.symbol+' · '+precise(Number(asset.quantity ?? 0))+' unités' : asset.symbol+' · quantité à renseigner')
                            : 'Solde actuel'}
                          {asset.is_stale && asset.pricing_mode === 'market' ? (asset.quote_time ? ' · cours ancien' : ' · cours indisponible') : ''}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0 items-center"><span className="text-sm font-semibold tabular-nums">{asset.pricing_mode === 'market' && Number(asset.quantity ?? 0) <= 0 ? 'À compléter' : money(asset.current_value)}</span>
                        <ChevronDown className={'w-4 h-4 text-white/35 transition-transform '+(isOpen?'rotate-180':'')}/></div>
                    </button>
                    <button type="button" aria-label={'Modifier ' + asset.name} title={'Modifier ' + asset.name}
                      onClick={() => {setEditing(asset);setLegacyBalance(undefined);setDialog(true);setMutationError('')}}
                      className="mr-3 sm:mr-5 shrink-0 rounded-full w-9 h-9 flex items-center justify-center bg-white/[0.05] hover:bg-white/10 text-white/65 transition-colors">
                      <Pencil className="w-4 h-4"/>
                    </button>
                    </div>
                    <AnimatePresence initial={false}>
                      {isOpen && <motion.div initial={reducedMotion?false:{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} className="overflow-hidden">
                        <div className="mx-5 mb-4 px-4 py-4 rounded-2xl bg-white/[0.035] border border-white/[0.055]">
                          <div className="grid grid-cols-2 gap-4">
                            <div><p className="text-[11px] text-white/40">Part de mes actifs</p>
                              <p className="text-base font-semibold mt-1">{totalAssets > 0 ? (asset.current_value/totalAssets*100).toLocaleString('fr-FR',{maximumFractionDigits:1})+' %' : '—'}</p></div>
                            {asset.pricing_mode === 'market' && <div>
                              <p className="text-[11px] text-white/40">Cours par unité</p><p className="text-sm mt-1">{asset.unit_price_eur == null ? 'Indisponible' : money(asset.unit_price_eur)}</p>
                            </div>}
                            <div><p className="text-[11px] text-white/40">{asset.pricing_mode === 'market' ? 'Date du cours' : 'Dernière modification'}</p>
                              <p className="text-xs mt-1 text-white/70">{asset.quote_time ? new Date(asset.quote_time).toLocaleString('fr-FR') : formatDate(asset.updated_at)}</p></div>
                          </div>
                          {asset.notes && <div className="mt-4"><p className="text-[11px] text-white/40">Notes</p><p className="mt-1 text-sm text-white/70 whitespace-pre-wrap break-words">{asset.notes}</p></div>}
                          <div className="flex gap-2 mt-5">
                            <button type="button" onClick={() => {setEditing(asset);setLegacyBalance(undefined);setDialog(true);setMutationError('')}}
                              className="flex-1 flex justify-center items-center gap-2 bg-white text-black text-xs font-semibold py-3 rounded-xl"><Pencil className="w-3.5 h-3.5"/>{asset.pricing_mode === 'market' && Number(asset.quantity ?? 0) <= 0 ? 'Renseigner mes parts' : asset.pricing_mode === 'market' ? 'Modifier' : 'Modifier le solde'}</button>
                            {Number(asset.allocated_value ?? 0) <= 0 && <button type="button" disabled={deleting} onClick={() => deletePending === asset.id ? void remove(asset.id) : setDeletePending(asset.id)}
                              className="flex-1 flex justify-center items-center gap-2 border border-rose-300/15 text-rose-300 text-xs py-3 rounded-xl disabled:opacity-50">
                              <Trash2 className="w-3.5 h-3.5"/>{deletePending === asset.id ? 'Confirmer' : 'Supprimer'}
                            </button>}
                          </div>
                        </div>
                      </motion.div>}
                    </AnimatePresence>
                  </div>
                })}
              </div>
            </section>
          })}
        </div>}
        <p className="flex gap-2 text-[11px] text-white/35 mt-6 leading-relaxed"><Clock3 className="w-4 h-4 shrink-0"/>
          Les crypto proviennent de CoinGecko. Les actions utilisent un flux public non officiel susceptible d’être différé ou indisponible.
        </p>
        <AssetDialog open={dialog} onClose={() => setDialog(false)} onSave={save} initial={editing}
          defaultCategory={newCategory}
          legacyBalance={legacyBalance}/>
      </main>
    </>
  )
}
