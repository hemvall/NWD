'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import AssetIcon from '@/components/assets/AssetIcon'
import { searchCatalogue, type Instrument } from '@/lib/instrument-catalog'

type Props = {
  category: 'stocks' | 'crypto'
  selected: Instrument | null
  onSelect: (instrument: Instrument) => void
  onClear: () => void
}

export default function InstrumentPicker({ category, selected, onSelect, onClear }: Props) {
  const [query, setQuery] = useState('')
  const [remote, setRemote] = useState<Instrument[]>([])
  const [loading, setLoading] = useState(false)
  const [warning, setWarning] = useState('')

  useEffect(() => {
    if (category !== 'stocks' || query.trim().length < 2) {
      setRemote([])
      setWarning('')
      setLoading(false)
      return
    }
    const controller = new AbortController()
    const timeout = setTimeout(async () => {
      setLoading(true)
      try {
        const response = await fetch('/api/instruments/search?q=' + encodeURIComponent(query.trim()), { signal: controller.signal })
        if (!response.ok) throw new Error('Search unavailable')
        const result: { results?: Instrument[]; warning?: string } = await response.json()
        setRemote(result.results ?? [])
        setWarning(result.warning ?? '')
      } catch {
        if (!controller.signal.aborted) {
          setRemote([])
          setWarning('Recherche en ligne indisponible, les suggestions courantes restent accessibles.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 330)
    return () => { controller.abort(); clearTimeout(timeout) }
  }, [category, query])

  const suggestions = useMemo(() => {
    const local = searchCatalogue(query, category)
    const seen = new Set<string>()
    return [...local, ...remote].filter(option => {
      if (seen.has(option.symbol)) return false
      seen.add(option.symbol)
      return true
    }).slice(0, 10)
  }, [category, query, remote])

  if (selected) {
    return (
      <div className="rounded-[20px] border border-emerald-300/20 bg-emerald-400/[0.065] p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 gap-3 items-center">
            <AssetIcon name={selected.name} symbol={selected.symbol} category={selected.category}/>
            <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-2 mb-1">
              <span className="text-[11px] font-semibold tracking-wider rounded-md bg-emerald-300/15 text-emerald-300 px-2 py-1">{selected.displaySymbol}</span>
              <span className="text-[11px] text-white/40">{selected.kind}</span>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <p className="font-semibold text-sm leading-5">{selected.name}</p>
            </div>
          </div>
          <button type="button" onClick={() => { onClear(); setQuery('') }} aria-label="Changer d'instrument"
            className="flex shrink-0 items-center gap-1 text-[11px] text-white/55 hover:text-white py-1">
            Changer <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
        {(selected.isin || selected.issuer || selected.exchange || selected.currency) && (
          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-[11px] text-white/45">
            {selected.isin && <span>ISIN : <strong className="text-white/70 font-medium">{selected.isin}</strong></span>}
            {selected.issuer && <span>{selected.issuer}</span>}
            {selected.exchange && <span>{selected.exchange}</span>}
            {selected.currency && <span>{selected.currency}</span>}
          </div>
        )}
        {selected.benchmark && <p className="text-[11px] text-white/40 mt-2">Indice : {selected.benchmark} · Réplication : {selected.replication ?? 'Non renseignée'}</p>}
      </div>
    )
  }

  return (
    <div>
      <label htmlFor="instrument-search" className="text-xs text-white/65 block mb-2">
        Rechercher une {category === 'stocks' ? 'action ou un ETF' : 'cryptomonnaie'}
      </label>
      <div className="relative">
        <Search className="h-4 w-4 text-white/40 absolute left-4 top-4" aria-hidden="true" />
        <input id="instrument-search" type="search" autoComplete="off" autoCorrect="off"
          value={query} onChange={event => setQuery(event.target.value)} 
          placeholder={category === 'stocks' ? 'S&P 500, ESEE, FR0011550185, Nvidia...' : 'Bitcoin, Solana, Ethereum...'}
          className="w-full h-12 pl-11 pr-4 text-sm rounded-2xl bg-white/[0.065] border border-white/10 text-white placeholder:text-white/25 outline-none focus:border-emerald-300/50" />
      </div>
      <div className="mt-2 border border-white/[0.085] rounded-[18px] overflow-hidden bg-[#1d1e20]" aria-label="Instruments trouvés">
        <div className="px-3 py-2 flex items-center justify-between border-b border-white/[0.06] text-[10px] text-white/35">
          <span>{query ? 'Résultats' : 'Suggestions populaires'}</span>
          {loading && <span>Recherche…</span>}
        </div>
        {suggestions.length === 0 ? (
          <p className="px-4 py-4 text-xs text-white/45">Aucun instrument trouvé. Essayez le nom, l’ISIN ou un autre ticker.</p>
        ) : suggestions.map(instrument => (
          <button type="button" key={instrument.symbol} onClick={() => { onSelect(instrument); setQuery('') }}
            className="flex w-full items-center gap-3 px-3 py-3.5 text-left border-b border-white/[0.055] last:border-0 hover:bg-white/[0.07] focus-visible:bg-white/[0.07] transition-colors">
            <AssetIcon name={instrument.name} symbol={instrument.symbol} category={instrument.category}/>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm text-white/90 font-semibold leading-4 truncate">{instrument.name}</p>
              <p className="text-[11px] text-white/40 mt-1 truncate">
                {instrument.displaySymbol}{instrument.isin ? ' · ' + instrument.isin : ''}
                {instrument.exchange ? ' · ' + instrument.exchange : ''}
              </p>
            </div>
            <span className="text-[10px] text-white/35 shrink-0">{instrument.kind}</span>
          </button>
        ))}
      </div>
      {warning && <p className="text-[11px] text-amber-300/75 mt-2" role="status">{warning}</p>}
    </div>
  )
}
