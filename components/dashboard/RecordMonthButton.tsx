'use client'

import { useState } from 'react'
import { CalendarCheck, Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { formatCurrency } from '@/lib/utils'

type Props = {
  totalAssets: number
  liabilities: number
  netWorth: number
  disabled?: boolean
  onSave: () => Promise<string>
}

export default function RecordMonthButton({ totalAssets, liabilities, netWorth, disabled, onSave }: Props) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const month = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }).format(new Date())

  async function save() {
    setSaving(true); setError('')
    try { await onSave(); setSaved(true); setOpen(false) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Enregistrement impossible.') }
    finally { setSaving(false) }
  }

  return <>
    <button type="button" disabled={disabled || saving} onClick={() => {setError(''); setSaved(false); setOpen(true)}}
      className="inline-flex items-center gap-2 rounded-full bg-white/[0.08] border border-white/10 px-4 py-2.5 text-sm font-medium hover:bg-white/[0.14] disabled:opacity-40 transition-colors">
      <CalendarCheck className="w-4 h-4 shrink-0" /> Enregistrer le mois
    </button>
    {saved && <p role="status" className="text-xs text-white/60 mt-2">Relevé de {month} enregistré. Aucun montant ajouté à tes actifs.</p>}
    <Dialog open={open} onOpenChange={v => !saving && setOpen(v)}>
      <DialogContent className="max-w-[calc(100vw-24px)] sm:max-w-sm rounded-[27px] !border-white/10 !bg-[#17181a] !text-white p-6">
        <DialogHeader>
          <DialogTitle>Relevé de {month}</DialogTitle>
          <DialogDescription className="text-white/50">Les soldes actuels seront enregistrés dans l’historique, sans modifier tes placements.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] p-4 text-sm">
          <div className="flex justify-between"><span className="text-white/50">Actifs</span><strong>{formatCurrency(totalAssets)}</strong></div>
          <div className="flex justify-between"><span className="text-white/50">Dettes</span><strong>{formatCurrency(liabilities)}</strong></div>
          <div className="flex justify-between pt-3 border-t border-white/10"><span>Patrimoine net</span><strong>{formatCurrency(netWorth)}</strong></div>
        </div>
        <p className="text-xs text-white/40">Si tu as déjà enregistré ce mois, le relevé mensuel sera actualisé.</p>
        {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
        <button type="button" onClick={() => void save()} disabled={saving || disabled}
          className="flex items-center justify-center gap-2 rounded-full bg-white text-black py-3.5 text-sm font-semibold disabled:opacity-40">
          {saving && <Loader2 className="w-4 h-4 animate-spin" />} Enregistrer
        </button>
      </DialogContent>
    </Dialog>
  </>
}
