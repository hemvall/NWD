'use client'

import { useState, useEffect } from 'react'
import { Loader2, Info } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'
import type { Asset, AssetCategory, AssetFormData } from '@/lib/types'
import { CATEGORY_LABELS } from '@/lib/portfolio'

type Props = {
  open: boolean
  onClose: () => void
  onSave: (data: AssetFormData) => Promise<void>
  initial?: Asset | null
  defaultCategory?: AssetCategory
  availableByCategory?: Partial<Record<AssetCategory, number>>
}

const CATEGORIES: AssetCategory[] = ['stocks','crypto','cash','real_estate','collection','retirement','other']
const EXAMPLES: Record<string, string> = {
  stocks: 'NVDA, GOOG, GOOGL, AAPL, MSFT, VWCE.DE…',
  crypto: 'BTC, SOL, ETH, XRP, ADA, AVAX…',
}
const textInput = 'w-full h-12 px-4 rounded-2xl bg-white/[0.065] border border-white/10 text-sm text-white outline-none focus:border-emerald-400/50 placeholder:text-white/25'

function newForm(category: AssetCategory): AssetFormData {
  return { name:'', category, value:'', notes:'', pricing_mode: category === 'stocks' || category === 'crypto' ? 'market' : 'manual',
    symbol:'', quantity:'', allocated_value: '' }
}

export default function AssetDialog({ open, onClose, onSave, initial, defaultCategory='cash', availableByCategory={} }: Props) {
  const [form,setForm] = useState<AssetFormData>(newForm(defaultCategory))
  const [saving,setSaving] = useState(false)
  const [error,setError] = useState('')
  useEffect(() => {
    setForm(initial ? {
      name:initial.name, category:initial.category, value:String(initial.value),
      notes:initial.notes ?? '', pricing_mode:initial.pricing_mode ?? 'manual',
      symbol:initial.symbol ?? '', quantity:initial.quantity != null ? String(initial.quantity) : '',
      allocated_value:initial.allocated_value != null ? String(initial.allocated_value) : '',
    } : newForm(defaultCategory))
    setError('')
  }, [open,initial,defaultCategory])

  const category = form.category
  const marketAllowed = category === 'stocks' || category === 'crypto'
  const market = marketAllowed && form.pricing_mode === 'market'
  const remaining = Math.max(0, availableByCategory[category] ?? 0)
  const existingAllocation = initial?.category === category ? Number(initial.allocated_value ?? 0) : 0
  const maxAllocation = remaining + existingAllocation

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const amount = Number(form.value || 0)
    const allocation = Number(form.allocated_value || 0)
    const quantity = Number(form.quantity || 0)
    const symbol = (form.symbol ?? '').trim().toUpperCase()
    const name = form.name.trim() || (market ? symbol : '')
    if (!name || name.length > 120 || !Number.isFinite(amount) || amount < 0 ||
        !Number.isFinite(allocation) || allocation < 0 || allocation > maxAllocation + 0.001) {
      setError('Vérifie le montant et la somme disponible à répartir.')
      return
    }
    if (market && (!/^[A-Z0-9][A-Z0-9.\-^]{0,15}$/.test(symbol) || !Number.isFinite(quantity) || quantity <= 0)) {
      setError('Indique un symbole valide et une quantité positive.')
      return
    }
    if (!market && (!form.value.trim() || !Number.isFinite(amount))) {
      setError('Indique la valeur actuelle de ce placement en euros.')
      return
    }
    setSaving(true); setError('')
    try {
      await onSave({
        ...form, name, value:String(amount),
        pricing_mode:market ? 'market' : 'manual',
        symbol:market ? symbol : '',
        quantity:market ? String(quantity) : '',
        allocated_value: String(allocation),
      })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Enregistrement impossible')
    } finally { setSaving(false) }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="w-[calc(100vw-24px)] sm:max-w-[460px] max-h-[88dvh] overflow-y-auto rounded-[27px] !border-white/10 !bg-[#17181a] !text-white p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="text-xl tracking-tight">{initial ? 'Modifier cette position' : 'Ajouter une position'}</DialogTitle>
          <DialogDescription className="text-sm text-white/40">
            Répartissez votre patrimoine existant, sans ajouter deux fois le même argent.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4 mt-2" onSubmit={submit}>
          {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <div className="space-y-2">
            <label htmlFor="holding-category" className="text-xs text-white/60">Portefeuille</label>
            <select id="holding-category" value={category} className={textInput} onChange={e => {
              const next = e.target.value as AssetCategory
              setForm(f => ({ ...f, category:next, pricing_mode:next === 'stocks' || next === 'crypto' ? 'market' : 'manual' }))
            }}>
              {CATEGORIES.map(c => <option key={c} value={c} className="bg-[#1b1c1e]">{CATEGORY_LABELS[c]}</option>)}
            </select>
          </div>
          {marketAllowed && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/[0.05]" role="group" aria-label="Mode de valorisation">
              {(['market','manual'] as const).map(mode => (
                <button key={mode} type="button" aria-pressed={form.pricing_mode === mode}
                  onClick={() => setForm(f => ({ ...f, pricing_mode:mode }))}
                  className={'rounded-xl py-3 text-xs font-semibold transition-colors ' + (form.pricing_mode === mode ? 'bg-white text-black' : 'text-white/45')}>
                  {mode === 'market' ? 'Cours automatique' : 'Montant manuel'}
                </button>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <label htmlFor="holding-name" className="text-xs text-white/60">Nom</label>
            <input id="holding-name" className={textInput} maxLength={120} value={form.name}
              onChange={e => setForm(f => ({ ...f, name:e.target.value }))}
              placeholder={market ? 'Ex. Nvidia, Bitcoin, Google' : 'Ex. Livret A, PEA, voiture'} />
          </div>
          {market ? <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="holding-symbol" className="text-xs text-white/60">Ticker / symbole</label>
                <input id="holding-symbol" className={textInput} required autoCapitalize="characters" maxLength={16}
                  value={form.symbol ?? ''} onChange={e => setForm(f => ({ ...f, symbol:e.target.value.toUpperCase() }))}
                  placeholder={category === 'crypto' ? 'BTC' : 'NVDA'} />
              </div>
              <div className="space-y-2">
                <label htmlFor="holding-quantity" className="text-xs text-white/60">Quantité détenue</label>
                <input id="holding-quantity" className={textInput} required type="number" step="any" min="0.000000000001"
                  inputMode="decimal" value={form.quantity ?? ''}
                  onChange={e => setForm(f => ({ ...f, quantity:e.target.value }))} placeholder="0.25" />
              </div>
            </div>
            <p className="text-[11px] text-white/35 -mt-2">{EXAMPLES[category]}</p>
            <div className="space-y-2">
              <label htmlFor="holding-fallback" className="text-xs text-white/60">Valeur de secours en € (facultatif)</label>
              <input id="holding-fallback" className={textInput} type="number" min="0" step="0.01" inputMode="decimal"
                value={form.value} onChange={e => setForm(f => ({ ...f, value:e.target.value }))} placeholder="0" />
              <p className="text-[11px] text-white/35">Affichée si aucun prix n’a jamais pu être récupéré. Les cours des actions peuvent être différés.</p>
            </div>
          </> : (
            <div className="space-y-2">
              <label htmlFor="holding-value" className="text-xs text-white/60">Valeur actuelle (€)</label>
              <input id="holding-value" className={textInput} required type="number" min="0" step="0.01" inputMode="decimal"
                value={form.value} onChange={e => setForm(f => ({ ...f, value:e.target.value }))} placeholder="2000" />
            </div>
          )}
          <div className="p-4 rounded-[20px] bg-emerald-400/[0.055] border border-emerald-300/10 space-y-3">
            <div className="flex items-start gap-2"><Info className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
              <p className="text-xs text-white/60 leading-relaxed">
                Combien provient de ton patrimoine <strong>déjà enregistré</strong> ? Cette somme sera retirée du montant non réparti du portefeuille, puis remplacée par la valeur de cette position.
              </p>
            </div>
            <div className="flex items-center justify-between text-xs"><span className="text-white/45">Reste disponible à répartir</span><strong className="text-emerald-300 tabular-nums">{formatCurrency(maxAllocation)}</strong></div>
            <label htmlFor="holding-allocation" className="text-xs text-white/60 block">Montant déjà comptabilisé (€)</label>
            <input id="holding-allocation" type="number" min="0" max={maxAllocation} step="0.01" inputMode="decimal"
              value={form.allocated_value ?? ''} onChange={e => setForm(f => ({ ...f, allocated_value:e.target.value }))}
              placeholder="0" className={textInput} />
            <p className="text-[11px] text-white/35">0 € = nouvel argent ajouté à ton patrimoine, pas un transfert.</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="holding-notes" className="text-xs text-white/60">Notes (optionnel)</label>
            <textarea id="holding-notes" className={textInput + ' h-20 py-3 resize-none'}
              value={form.notes ?? ''} onChange={e => setForm(f => ({ ...f, notes:e.target.value }))}
              placeholder="Courtier, wallet, compte, prix de revient..." />
          </div>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={saving} className="flex-1 rounded-full bg-white/[0.08] text-white/70 py-3.5 text-sm disabled:opacity-50">Annuler</button>
            <button type="submit" disabled={saving} className="flex-1 rounded-full bg-white text-black py-3.5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {initial ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
