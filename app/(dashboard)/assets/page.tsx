'use client'

import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Bitcoin, ChevronDown, Landmark, Layers3, Pencil, Plus, Search, Trash2, TrendingUp } from 'lucide-react'
import Header from '@/components/layout/Header'
import AssetDialog from '@/components/assets/AssetDialog'
import { useAssets } from '@/hooks/useAssets'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Asset, AssetCategory, AssetFormData } from '@/lib/types'

type Filter = 'all' | 'stocks' | 'crypto' | 'cash' | 'other'

const FILTERS: { id: Filter; label: string; icon: typeof TrendingUp }[] = [
  { id: 'all', label: 'Tous', icon: Layers3 },
  { id: 'stocks', label: 'Bourse', icon: TrendingUp },
  { id: 'crypto', label: 'Crypto', icon: Bitcoin },
  { id: 'cash', label: 'Épargne', icon: Landmark },
  { id: 'other', label: 'Autres', icon: Layers3 },
]

const OTHER_CATEGORIES: AssetCategory[] = ['retirement', 'real_estate', 'collection', 'other']
const GROUP_LABELS: Record<AssetCategory, string> = {
  cash: 'Épargne et livrets',
  stocks: 'Bourse et ETF',
  crypto: 'Cryptomonnaies',
  real_estate: 'Immobilier',
  retirement: 'Retraite',
  collection: 'Collections',
  other: 'Autres actifs',
}
const GROUP_ICONS: Record<AssetCategory, typeof TrendingUp> = {
  cash: Landmark, stocks: TrendingUp, crypto: Bitcoin,
  real_estate: Layers3, retirement: Landmark, collection: Layers3, other: Layers3,
}
const COLORS: Record<AssetCategory, string> = {
  cash: '#58c8cf', stocks: '#3bd996', crypto: '#a18af5',
  real_estate: '#e5b16b', retirement: '#86bbdb', collection: '#e4a4b8', other: '#a5a5a5',
}

export default function AssetsPage() {
  const { assets, totalAssets, isLoading, error, addAsset, updateAsset, deleteAsset } = useAssets()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [opened, setOpened] = useState<string | null>(null)
  const [dialog, setDialog] = useState(false)
  const [editing, setEditing] = useState<Asset | null>(null)
  const [deletePending, setDeletePending] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [mutationError, setMutationError] = useState<string | null>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const category = params.get('category')
    if (category && FILTERS.some(f => f.id === category)) setFilter(category as Filter)
    if (params.get('add') === '1') setDialog(true)
  }, [])

  const visible = useMemo(() => assets.filter(a => {
    const categoryMatch = filter === 'all' || (filter === 'other' ? OTHER_CATEGORIES.includes(a.category) : a.category === filter)
    const search = (a.name + ' ' + (a.notes ?? '')).toLocaleLowerCase('fr-FR')
    return categoryMatch && search.includes(query.toLocaleLowerCase('fr-FR').trim())
  }), [assets, filter, query])

  const groups = useMemo(() => {
    const order: AssetCategory[] = ['stocks', 'crypto', 'cash', 'retirement', 'real_estate', 'collection', 'other']
    return order.map(category => ({
      category, items: visible.filter(a => a.category === category),
    })).filter(group => group.items.length > 0)
  }, [visible])

  const selectedTotal = visible.reduce((sum, a) => sum + a.value, 0)
  function add(category?: Filter) {
    setEditing(null)
    setMutationError(null)
    if (category) setFilter(category)
    setDialog(true)
  }
  async function save(form: AssetFormData) {
    if (editing) await updateAsset(editing.id, form)
    else await addAsset(form)
  }
  async function remove(id: string) {
    setDeleting(true)
    setMutationError(null)
    try {
      await deleteAsset(id)
      setOpened(null)
      setDeletePending(null)
    } catch (e) {
      setMutationError(e instanceof Error ? e.message : 'La suppression a échoué')
    } finally {
      setDeleting(false)
    }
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

        <div className="finance-surface p-5 sm:p-7 mb-6">
          <p className="text-sm text-white/50">Total des actifs enregistrés</p>
          <p className="text-4xl sm:text-5xl tracking-[-0.065em] tabular-nums font-semibold mt-3">{isLoading ? '—' : formatCurrency(totalAssets)}</p>
          <div className="h-px bg-white/[0.08] my-5" />
          <p className="text-xs text-white/35">{assets.length} position{assets.length > 1 ? 's' : ''} · Valorisation manuelle en euros</p>
        </div>

        <div className="flex gap-2 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 pb-3 no-scrollbar" role="group" aria-label="Filtrer par portefeuille">
          {FILTERS.map(({ id, label, icon: Icon }) => (
            <button type="button" key={id} onClick={() => { setFilter(id); setOpened(null); setDeletePending(null) }}
              aria-pressed={filter === id}
              className={'flex items-center shrink-0 gap-2 px-4 py-2.5 rounded-full text-sm transition-all border ' + (filter === id ? 'bg-white text-black border-white' : 'bg-white/[0.04] text-white/55 border-white/[0.08] hover:border-white/25 hover:text-white')}>
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-3 px-4 h-12 border border-white/[0.10] bg-white/[0.04] rounded-2xl mt-3 mb-5 focus-within:border-emerald-400/40 transition-colors">
          <Search className="w-4 h-4 text-white/35 shrink-0" />
          <input type="search" value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher une ligne, un ticker, un livret..." aria-label="Rechercher un placement"
            className="w-full h-full bg-transparent outline-none text-sm text-white placeholder:text-white/25" />
        </label>

        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-lg font-semibold">Mes lignes <span className="text-white/35 font-normal">({visible.length})</span></h2>
          <span className="text-sm text-white/50 tabular-nums">{formatCurrency(selectedTotal)}</span>
        </div>

        {(error || mutationError) && <p role="alert" className="mb-4 text-sm text-rose-300">{mutationError || 'Impossible de charger les placements. ' + String(error)}</p>}

        {isLoading ? (
          <div className="space-y-3">{[0, 1, 2].map(n => <div key={n} className="h-28 animate-pulse finance-surface" />)}</div>
        ) : !visible.length ? (
          <div className="finance-surface text-center px-6 py-12">
            <p className="text-lg font-medium">{assets.length ? 'Aucun résultat' : 'Votre portefeuille commence ici'}</p>
            <p className="text-sm text-white/40 mt-2 max-w-xs mx-auto">{assets.length ? 'Essayez un autre filtre ou une autre recherche.' : 'Ajoutez une ligne pour chaque ETF, action, cryptomonnaie ou compte épargne.'}</p>
            <button type="button" onClick={() => add()} className="inline-flex items-center gap-2 text-sm bg-white text-black font-medium rounded-full px-5 py-3 mt-6 hover:bg-white/85">
              <Plus className="w-4 h-4" /> Ajouter une position
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map(({ category, items }) => {
              const Icon = GROUP_ICONS[category]
              const total = items.reduce((sum, item) => sum + item.value, 0)
              return (
                <section key={category} className="finance-surface overflow-hidden">
                  <div className="flex justify-between items-center gap-3 px-5 py-4 border-b border-white/[0.07]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-[14px] flex items-center justify-center" style={{ backgroundColor: COLORS[category] + '18', color: COLORS[category] }}><Icon className="w-[19px] h-[19px]" /></div>
                      <div className="min-w-0"><h3 className="text-sm font-semibold">{GROUP_LABELS[category]}</h3><p className="text-xs text-white/35 mt-0.5">{items.length} ligne{items.length > 1 ? 's' : ''}</p></div>
                    </div>
                    <span className="font-semibold tabular-nums tracking-tight text-sm sm:text-base whitespace-nowrap">{formatCurrency(total)}</span>
                  </div>
                  <div className="divide-y divide-white/[0.065]">
                    {items.map(asset => {
                      const isOpen = opened === asset.id
                      return (
                        <div key={asset.id}>
                          <button type="button" onClick={() => { setOpened(isOpen ? null : asset.id); setDeletePending(null) }} aria-expanded={isOpen}
                            className="flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-white/[0.035] transition-colors min-h-[76px]">
                            <div className="h-9 w-9 shrink-0 rounded-full bg-white/[0.055] border border-white/[0.065] flex items-center justify-center text-sm font-semibold text-white/80">{asset.name.trim().charAt(0).toUpperCase() || '•'}</div>
                            <div className="min-w-0 flex-1"><p className="font-medium text-sm truncate">{asset.name}</p><p className="text-[11px] text-white/35 mt-0.5 truncate">{asset.notes || 'Toucher pour consulter les détails'}</p></div>
                            <div className="flex items-center gap-2 shrink-0"><span className="text-sm font-semibold tabular-nums">{formatCurrency(asset.value)}</span><ChevronDown className={'w-4 h-4 text-white/30 transition-transform ' + (isOpen ? 'rotate-180' : '')} /></div>
                          </button>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div initial={reducedMotion ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                <div className="mx-5 mb-4 px-4 py-4 rounded-2xl bg-white/[0.035] border border-white/[0.055]">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div><p className="text-[11px] text-white/35">Part des actifs</p><p className="text-base font-semibold mt-1 tabular-nums">{totalAssets > 0 ? (asset.value / totalAssets * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %' : '—'}</p></div>
                                    <div><p className="text-[11px] text-white/35">Dernière mise à jour</p><p className="text-sm mt-1">{formatDate(asset.updated_at)}</p></div>
                                  </div>
                                  {asset.notes && <div className="mt-4"><p className="text-[11px] text-white/35">Notes / détail de la position</p><p className="mt-1 text-sm text-white/70 whitespace-pre-wrap break-words">{asset.notes}</p></div>}
                                  <div className="flex gap-2 mt-5">
                                    <button type="button" onClick={() => { setEditing(asset); setDialog(true); setMutationError(null) }} className="flex-1 flex justify-center items-center gap-2 rounded-xl bg-white text-black text-xs font-semibold py-3 hover:bg-white/85"><Pencil className="h-3.5 w-3.5" /> Modifier</button>
                                    <button type="button" disabled={deleting} onClick={() => deletePending === asset.id ? void remove(asset.id) : setDeletePending(asset.id)}
                                      className="flex-1 flex justify-center items-center gap-1.5 rounded-xl border border-rose-300/15 text-rose-300 text-xs py-3 hover:bg-rose-500/10 disabled:opacity-50">
                                      <Trash2 className="h-3.5 w-3.5" /> {deletePending === asset.id ? 'Confirmer' : 'Supprimer'}
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}

        <p className="text-xs text-white/30 mt-6 leading-relaxed">Saisissez vos positions et leur valeur totale en euros. Les montants ne sont pas synchronisés avec les marchés.</p>

        <AssetDialog open={dialog} onClose={() => setDialog(false)} onSave={save} initial={editing}
          defaultCategory={filter === 'all' || filter === 'other' ? 'stocks' : filter} />
      </main>
    </>
  )
}
