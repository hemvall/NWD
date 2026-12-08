'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Asset, AssetCategory, AssetFormData } from '@/lib/types'

interface Props {
  open: boolean
  onClose: () => void
  onSave: (data: AssetFormData) => Promise<void>
  initial?: Asset | null
  defaultCategory?: AssetCategory
}

const CATEGORIES: { key: AssetCategory; label: string }[] = [
  { key: 'stocks', label: 'Bourse / ETF / PEA / CTO' },
  { key: 'crypto', label: 'Cryptomonnaies' },
  { key: 'cash', label: 'Épargne / Livrets' },
  { key: 'retirement', label: 'Retraite' },
  { key: 'real_estate', label: 'Immobilier' },
  { key: 'collection', label: 'Collection' },
  { key: 'other', label: 'Autre actif' },
]

export default function AssetDialog({ open, onClose, onSave, initial, defaultCategory = 'cash' }: Props) {
  const [form, setForm] = useState<AssetFormData>({ name: '', category: defaultCategory, value: '', notes: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setForm(initial ? {
      name: initial.name,
      category: initial.category,
      value: String(initial.value),
      notes: initial.notes ?? '',
    } : { name: '', category: defaultCategory, value: '', notes: '' })
    setError(null)
  }, [open, initial, defaultCategory])

  const nameHint = form.category === 'stocks' ? 'Ex. ETF MSCI World, Nvidia, PEA...' :
    form.category === 'crypto' ? 'Ex. Bitcoin, Solana, Ethereum...' :
    form.category === 'cash' ? 'Ex. Livret A, LDDS, Compte courant...' : 'Nom du placement'
  const noteHint = form.category === 'stocks' ? 'Ticker, quantité, courtier, prix de revient…' :
    form.category === 'crypto' ? 'Symbole, quantité, plateforme, wallet…' :
    form.category === 'cash' ? 'Banque, taux, type de livret…' : 'Informations complémentaires'

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const value = Number(form.value)
    if (!form.name.trim() || !Number.isFinite(value) || value < 0 || !form.value.trim()) return
    setSaving(true)
    setError(null)
    try {
      await onSave({ ...form, name: form.name.trim(), value: String(value) })
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible d’enregistrer ce placement.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="w-[calc(100vw-24px)] sm:max-w-[460px] max-h-[88dvh] overflow-y-auto rounded-[26px] !border-white/10 !bg-[#151617] !text-white p-5 sm:p-7">
        <DialogHeader>
          <DialogTitle className="text-xl tracking-tight">{initial ? 'Modifier le placement' : 'Ajouter un placement'}</DialogTitle>
          <DialogDescription className="text-white/40 text-sm">
            Une ligne par action, ETF, crypto ou livret. Indiquez sa valeur totale actuelle en euros.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 mt-2">
          {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
          <div className="space-y-1.5">
            <Label htmlFor="asset-name" className="text-white/70">Nom de la position</Label>
            <Input id="asset-name" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder={nameHint} className="h-12 !bg-white/[0.055] !border-white/10 text-white placeholder:text-white/25 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-white/70">Type de placement</Label>
            <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v as AssetCategory }))}>
              <SelectTrigger className="w-full h-12 !bg-white/[0.055] !border-white/10 text-white rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent className="!bg-[#1b1c1e] !border-white/10 !text-white">
                {CATEGORIES.map(c => <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asset-value" className="text-white/70">Valeur totale (€)</Label>
            <Input id="asset-value" type="number" inputMode="decimal" min="0" step="0.01" required value={form.value}
              onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder="0,00"
              className="h-12 !bg-white/[0.055] !border-white/10 text-white placeholder:text-white/25 rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="asset-notes" className="text-white/70">Détails <span className="text-white/30">(facultatif)</span></Label>
            <Textarea id="asset-notes" rows={3} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder={noteHint} className="!bg-white/[0.055] !border-white/10 text-white placeholder:text-white/25 rounded-xl resize-none" />
          </div>
          <div className="flex gap-2 pt-3">
            <button type="button" onClick={onClose} disabled={saving} className="flex-1 rounded-full py-3.5 text-sm bg-white/[0.07] text-white/70 hover:bg-white/10 disabled:opacity-50">Annuler</button>
            <button type="submit" disabled={saving} className="flex-1 rounded-full py-3.5 text-sm bg-white text-black font-semibold flex items-center justify-center gap-2 hover:bg-white/85 disabled:opacity-50">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {initial ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
