'use client'

import { useState, useEffect } from 'react'
import { ChevronDown, ChevronUp, Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'
import { CATEGORY_LABELS } from '@/lib/portfolio'
import { instrumentNotes, knownInstrument, type Instrument } from '@/lib/instrument-catalog'
import InstrumentPicker from '@/components/assets/InstrumentPicker'
import type { Asset, AssetCategory, AssetFormData } from '@/lib/types'

type Props = {
  open: boolean
  onClose: () => void
  onSave: (data: AssetFormData) => Promise<void>
  initial?: Asset | null
  defaultCategory?: AssetCategory
  availableByCategory?: Partial<Record<AssetCategory, number>>
}

const CATEGORIES: AssetCategory[] = ['stocks', 'crypto', 'cash', 'real_estate', 'collection', 'retirement', 'other']
const accurateEuro = (amount: number) => new Intl.NumberFormat('fr-FR', {
  style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(amount)
const textInput = 'w-full h-12 px-4 rounded-2xl bg-white/[0.065] border border-white/10 text-sm text-white outline-none focus:border-emerald-400/50 placeholder:text-white/25'

function newForm(category: AssetCategory): AssetFormData {
  return {
    name: '', category, value: '', notes: '',
    pricing_mode: category === 'stocks' || category === 'crypto' ? 'market' : 'manual',
    symbol: '', quantity: '', allocated_value: '',
  }
}

function fromAsset(asset: Asset): Instrument | null {
  if (!asset.symbol || asset.pricing_mode !== 'market') return null
  return knownInstrument(asset.symbol) ?? {
    category: asset.category === 'crypto' ? 'crypto' : 'stocks',
    symbol: asset.symbol,
    displaySymbol: asset.symbol.replace(/\.(PA|DE|L|AS|MI|SW)$/i, ''),
    name: asset.name,
    kind: asset.category === 'crypto' ? 'Crypto' : 'Action',
  }
}

export default function AssetDialog({
  open, onClose, onSave, initial, defaultCategory = 'cash', availableByCategory = {},
}: Props) {
  const [form, setForm] = useState<AssetFormData>(() => newForm(defaultCategory))
  const [instrument, setInstrument] = useState<Instrument | null>(null)
  const [quote, setQuote] = useState<{ price_eur: number; updated_at: string } | null>(null)
  const [quoteLoading, setQuoteLoading] = useState(false)
  const [allocationEdited, setAllocationEdited] = useState(false)
  const [allocationOpen, setAllocationOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setForm(initial ? {
      name: initial.name,
      category: initial.category,
      value: String(initial.value),
      notes: initial.notes ?? '',
      pricing_mode: initial.pricing_mode ?? 'manual',
      symbol: initial.symbol ?? '',
      quantity: initial.quantity != null && Number(initial.quantity) > 0 ? String(initial.quantity) : '',
      allocated_value: initial.allocated_value != null ? String(initial.allocated_value) : '',
    } : newForm(defaultCategory))
    setInstrument(initial ? fromAsset(initial) : null)
    setAllocationEdited(Boolean(initial))
    setAllocationOpen(false)
    setQuote(null)
    setError('')
  }, [open, initial, defaultCategory])

  const category = form.category
  const marketAllowed = category === 'stocks' || category === 'crypto'
  const market = marketAllowed && form.pricing_mode === 'market'
  const remaining = Math.max(0, availableByCategory[category] ?? 0)
  const existingAllocation = initial?.category === category ? Math.max(0, Number(initial.allocated_value ?? 0)) : 0
  const maxAllocation = remaining + existingAllocation

  useEffect(() => {
    if (!market || !instrument) {
      setQuote(null)
      setQuoteLoading(false)
      return
    }
    const controller = new AbortController()
    setQuote(null)
    setQuoteLoading(true)
    const parameter = category === 'crypto' ? 'crypto' : 'stocks'
    const url = '/api/market-quotes?' + parameter + '=' + encodeURIComponent(instrument.symbol)
    void fetch(url, { signal: controller.signal }).then(response => response.json())
      .then((data: { prices?: Record<string, { price_eur: number; updated_at: string }> }) => {
        if (controller.signal.aborted) return
        const current = data.prices?.[category + ':' + instrument.symbol.toUpperCase()]
        if (current && Number.isFinite(current.price_eur) && current.price_eur > 0) setQuote(current)
      })
      .catch(() => { /* Keep the fallback valuation available when quotes fail. */ })
      .finally(() => { if (!controller.signal.aborted) setQuoteLoading(false) })
    return () => controller.abort()
  }, [category, instrument?.symbol, market])

  const quantity = Number(form.quantity ?? 0)
  const estimatedValue = quote && Number.isFinite(quantity) && quantity > 0
    ? quote.price_eur * quantity : null

  useEffect(() => {
    if (allocationEdited || !open) return
    const amount = market ? estimatedValue : Number(form.value || 0)
    if (amount === null || !Number.isFinite(amount) || amount <= 0) {
      setForm(previous => previous.allocated_value ? { ...previous, allocated_value: '' } : previous)
      return
    }
    const proposed = Math.min(maxAllocation, amount)
    const next = proposed.toFixed(2)
    setForm(previous => previous.allocated_value === next ? previous : { ...previous, allocated_value: next })
  }, [open, allocationEdited, market, estimatedValue, form.value, maxAllocation])

  function selectInstrument(value: Instrument) {
    setInstrument(value)
    setQuote(null)
    setForm(previous => ({
      ...previous, category: value.category, pricing_mode: 'market',
      name: value.name, symbol: value.symbol, value: '',
      notes: instrumentNotes(value),
      allocated_value: '',
    }))
    setAllocationEdited(false)
    setError('')
  }

  function changeCategory(value: AssetCategory) {
    setForm(newForm(value))
    setInstrument(null)
    setQuote(null)
    setAllocationEdited(false)
    setAllocationOpen(false)
    setError('')
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    const amount = Number(form.value || 0)
    const allocated = Number(form.allocated_value || 0)
    const units = Number(form.quantity || 0)
    const symbol = instrument?.symbol ?? ''
    if (!form.name.trim() || form.name.length > 150 ||
      !Number.isFinite(amount) || amount < 0 ||
      !Number.isFinite(allocated) || allocated < 0 || allocated > maxAllocation + 0.001) {
      setError('Vérifie les informations et le montant à répartir.')
      return
    }
    if (market && (!instrument || !/^[A-Z0-9][A-Z0-9.\-^=]{0,15}$/.test(symbol) ||
      !Number.isFinite(units) || units <= 0)) {
      setError('Sélectionne un instrument et indique une quantité positive.')
      return
    }
    if (market && estimatedValue === null && amount <= 0) {
      setError('Cours indisponible : renseigne une valeur de secours pour pouvoir enregistrer cette position.')
      return
    }
    if (!market && !form.value.trim()) {
      setError('Indique la valeur actuelle de ce placement en euros.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({
        ...form, name: form.name.trim(), value: String(amount),
        pricing_mode: market ? 'market' : 'manual',
        symbol: market ? symbol : '',
        quantity: market ? String(units) : '',
        allocated_value: String(allocated),
      })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Enregistrement impossible')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => !value && onClose()}>
      <DialogContent className="w-[calc(100vw-24px)] sm:max-w-[480px] max-h-[88dvh] overflow-y-auto rounded-[27px] !border-white/10 !bg-[#17181a] !text-white p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="text-xl tracking-tight">{initial ? 'Modifier cette position' : 'Ajouter un placement'}</DialogTitle>
          <DialogDescription className="text-sm text-white/40">
            Choisis ton instrument, puis indique combien de parts tu possèdes.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4 mt-2" onSubmit={submit}>
          {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{error}</p>}
          <div className="space-y-2">
            <label htmlFor="holding-category" className="text-xs text-white/60">Type de portefeuille</label>
            <select id="holding-category" value={category} className={textInput}
              onChange={event => changeCategory(event.target.value as AssetCategory)}>
              {CATEGORIES.map(value => (
                <option key={value} value={value} className="bg-[#1b1c1e]">{CATEGORY_LABELS[value]}</option>
              ))}
            </select>
          </div>

          {marketAllowed && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/[0.05]" role="group" aria-label="Mode de valorisation">
              {(['market', 'manual'] as const).map(mode => (
                <button key={mode} type="button" aria-pressed={form.pricing_mode === mode}
                  onClick={() => setForm(previous => ({ ...previous, pricing_mode: mode }))}
                  className={'rounded-xl py-3 text-xs font-semibold transition-colors ' +
                    (form.pricing_mode === mode ? 'bg-white text-black' : 'text-white/45')}>
                  {mode === 'market' ? 'Cours automatique' : 'Valeur manuelle'}
                </button>
              ))}
            </div>
          )}

          {market ? (
            <>
              <InstrumentPicker category={category === 'crypto' ? 'crypto' : 'stocks'}
                selected={instrument} onSelect={selectInstrument}
                onClear={() => {
                  setInstrument(null); setQuote(null)
                  setForm(previous => ({ ...previous, name: '', symbol: '', notes: '', value: '', allocated_value: '' }))
                  setAllocationEdited(false)
                }} />
              {instrument && <>
                <div className="space-y-2">
                  <label htmlFor="holding-quantity" className="text-xs text-white/60">Nombre de parts / quantité détenue</label>
                  <input id="holding-quantity" className={textInput} type="number" step="any"
                    min="0.000000000001" inputMode="decimal" required
                    value={form.quantity ?? ''}
                    onChange={event => setForm(previous => ({ ...previous, quantity: event.target.value }))}
                    placeholder="Ex. 10" />
                </div>
                <div className="rounded-[18px] border border-white/[0.08] bg-white/[0.035] p-4">
                  <p className="text-xs text-white/40">Valorisation estimée</p>
                  <p className="text-2xl font-semibold tracking-tight tabular-nums mt-1">
                    {estimatedValue !== null ? accurateEuro(estimatedValue) : '—'}
                  </p>
                  <p className="text-[11px] text-white/35 mt-2">
                    {quoteLoading ? 'Recherche du cours…' :
                      quote ? accurateEuro(quote.price_eur) + ' / part · cotation du ' + new Date(quote.updated_at).toLocaleString('fr-FR') :
                      'Cours temporairement indisponible : tu peux enregistrer une valeur de secours.'}
                  </p>
                </div>
                <div className="space-y-2">
                  <label htmlFor="holding-fallback" className="text-xs text-white/60">Valeur de secours en € (facultatif)</label>
                  <input id="holding-fallback" className={textInput} type="number" min="0" step="0.01"
                    inputMode="decimal" value={form.value}
                    onChange={event => setForm(previous => ({ ...previous, value: event.target.value }))}
                    placeholder={estimatedValue !== null ? estimatedValue.toFixed(2) : '0'} />
                </div>
              </>}
            </>
          ) : (
            <>
              <div className="space-y-2">
                <label htmlFor="holding-name" className="text-xs text-white/60">Nom du placement</label>
                <input id="holding-name" className={textInput} required maxLength={150}
                  value={form.name} onChange={event => setForm(previous => ({ ...previous, name: event.target.value }))}
                  placeholder="Ex. Livret A, voiture, PEA…" />
              </div>
              <div className="space-y-2">
                <label htmlFor="holding-value" className="text-xs text-white/60">Valeur actuelle (€)</label>
                <input id="holding-value" className={textInput} required type="number" min="0" step="0.01"
                  inputMode="decimal" value={form.value}
                  onChange={event => setForm(previous => ({ ...previous, value: event.target.value }))}
                  placeholder="2000" />
              </div>
            </>
          )}

          {(!market || instrument) && (
            <>
              <div className="rounded-[20px] border border-white/[0.08] bg-white/[0.035] overflow-hidden">
                <button type="button" onClick={() => setAllocationOpen(previous => !previous)}
                  aria-expanded={allocationOpen} className="w-full flex items-center justify-between gap-3 p-4 text-left">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white/70">Répartition du patrimoine</p>
                    <p className="text-[11px] text-white/35 mt-1">
                      {formatCurrency(Number(form.allocated_value || 0))} repris de ton patrimoine existant
                    </p>
                  </div>
                  {allocationOpen ? <ChevronUp className="h-4 w-4 text-white/40 shrink-0" /> :
                    <ChevronDown className="h-4 w-4 text-white/40 shrink-0" />}
                </button>
                {allocationOpen && (
                  <div className="px-4 pb-4 border-t border-white/[0.06] pt-4 space-y-3">
                    <p className="text-xs text-white/45 leading-relaxed">
                      Si cet argent est déjà inclus dans ton patrimoine, on le déduit du solde non réparti.
                      Sinon, laisse 0 € : ce sera un nouvel actif.
                    </p>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/45">Solde disponible</span>
                      <strong className="text-emerald-300">{formatCurrency(maxAllocation)}</strong>
                    </div>
                    <label htmlFor="holding-allocation" className="text-xs text-white/60 block">Montant déjà comptabilisé (€)</label>
                    <input id="holding-allocation" type="number" min="0" max={maxAllocation} step="0.01"
                      inputMode="decimal" value={form.allocated_value ?? ''}
                      onChange={event => {
                        setAllocationEdited(true)
                        setForm(previous => ({ ...previous, allocated_value: event.target.value }))
                      }} className={textInput} />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label htmlFor="holding-notes" className="text-xs text-white/60">
                  Informations complémentaires (facultatif)
                </label>
                <textarea id="holding-notes" className={textInput + ' h-24 py-3 resize-none'}
                  value={form.notes ?? ''}
                  onChange={event => setForm(previous => ({ ...previous, notes: event.target.value }))}
                  placeholder="Émetteur, ISIN, courtier, wallet, prix de revient…" />
              </div>
            </>
          )}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={saving}
              className="flex-1 rounded-full bg-white/[0.08] text-white/70 py-3.5 text-sm disabled:opacity-50">
              Annuler
            </button>
            <button type="submit" disabled={saving || (market && !instrument)}
              className="flex-1 rounded-full bg-white text-black py-3.5 text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-40">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {initial ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
