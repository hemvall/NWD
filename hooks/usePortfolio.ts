'use client'

import { useEffect, useMemo, useRef } from 'react'
import useSWR from 'swr'
import { createClient } from '@/lib/supabase/client'
import { useAssets } from '@/hooks/useAssets'
import { useLiabilities } from '@/hooks/useLiabilities'
import { useSnapshots } from '@/hooks/useSnapshots'
import { buildPortfolio, manualAnchor, monthlyRecordDate, portfolioAssetDetails, portfolioLiabilityDetails } from '@/lib/portfolio'

type Quote = { price_eur: number; updated_at: string; source: string }
type Response = { prices: Record<string, Quote>; warnings: string[]; checked_at: string }

const fetcher = async (url: string): Promise<Response> => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Cotations indisponibles')
  return res.json()
}

export function usePortfolio() {
  const holdings = useAssets()
  const debts = useLiabilities()
  const timeline = useSnapshots()
  const symbols = useMemo(() => {
    const stockSymbols = [...new Set(holdings.assets.filter(a => a.pricing_mode === 'market' && a.category === 'stocks' && a.symbol).map(a => a.symbol!.toUpperCase()))].sort()
    const cryptoSymbols = [...new Set(holdings.assets.filter(a => a.pricing_mode === 'market' && a.category === 'crypto' && a.symbol).map(a => a.symbol!.toUpperCase()))].sort()
    const pairs = [...stockSymbols.map(s => 'stocks:' + s), ...cryptoSymbols.map(s => 'crypto:' + s)]
    return { pairs, url: pairs.length ? '/api/market-quotes?stocks=' + stockSymbols.join(',') + '&crypto=' + cryptoSymbols.join(',') : null }
  }, [holdings.assets])
  const quotes = useSWR<Response>(symbols.url, fetcher, { refreshInterval: 15 * 60 * 1000, revalidateOnFocus: true })
  const pricing = Object.fromEntries(Object.entries(quotes.data?.prices ?? {}).map(([k,v]) => [k, { price_eur: v.price_eur, updated_at: v.updated_at }]))
  const anchor = manualAnchor(timeline.snapshots)
  const liabilities = debts.liabilities.length ? debts.totalLiabilities : Number(anchor?.total_liabilities ?? 0)
  const summary = buildPortfolio(holdings.assets, timeline.snapshots, liabilities, pricing)
  const error = holdings.error || debts.error || timeline.error
  const isLoading = holdings.isLoading || debts.isLoading || timeline.isLoading || Boolean(symbols.url && quotes.isLoading)
  const inFlight = useRef<string | null>(null)

  // Price observations are cached on their own row; RLS restricts updates.
  useEffect(() => {
    const fresh = quotes.data?.prices
    if (!fresh || !Object.keys(fresh).length) return
    const toUpdate = holdings.assets.filter(a => {
      const quote = fresh[a.category + ':' + (a.symbol ?? '').toUpperCase()]
      return quote && quote.updated_at !== a.quote_updated_at
    })
    if (!toUpdate.length) return
    void (async () => {
      const db = createClient()
      await Promise.all(toUpdate.map(a => {
        const quote = fresh[a.category + ':' + (a.symbol ?? '').toUpperCase()]
        return db.from('assets').update({ price_eur: quote.price_eur, quote_updated_at: quote.updated_at })
          .eq('id', a.id).eq('user_id', a.user_id)
      }))
      // Do not mutate SWR here: quote freshness should not repeatedly trigger an update loop.
    })()
  }, [quotes.data, holdings.assets])

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' })
  const hasExistingToday = timeline.snapshots.some(s => s.snapshot_date === today)
  const quoteReady = summary.positions.every(p => p.pricing_mode !== 'market' || (p.unit_price_eur !== null && !p.is_stale))
  const canSnapshot = !error && !isLoading && !hasExistingToday && quoteReady && Boolean(anchor || summary.positions.length)
  useEffect(() => {
    if (!canSnapshot || inFlight.current === today) return
    inFlight.current = today
    void (async () => {
      const db = createClient()
      const { data: { user } } = await db.auth.getUser()
      if (!user) return
      const { data: existing } = await db.from('net_worth_snapshots').select('id').eq('user_id', user.id).eq('snapshot_date', today).maybeSingle()
      if (existing) return
      const assetDetails = portfolioAssetDetails(summary)
      const { error } = await db.from('net_worth_snapshots').insert({
        user_id: user.id, snapshot_date: today, is_automatic: true,
        total_assets: summary.totalAssets, total_liabilities: summary.liabilities,
        net_worth: summary.netWorth, asset_details: assetDetails,
        liability_details: portfolioLiabilityDetails(summary, debts.liabilities),
      })
      if (!error) await timeline.mutate()
    })().catch(() => { inFlight.current = null })
  }, [canSnapshot, today, anchor, summary, timeline.mutate])

  async function saveMonthlyRecord() {
    if (isLoading || error) throw new Error('Le patrimoine doit être chargé avant de créer le relevé.')
    const date = monthlyRecordDate(timeline.snapshots, today)
    const db = createClient()
    const { data: { user } } = await db.auth.getUser()
    if (!user) throw new Error('Reconnecte-toi pour enregistrer le relevé.')
    const { error: saveError } = await db.from('net_worth_snapshots').upsert({
      user_id: user.id, snapshot_date: date, is_automatic: true,
      total_assets: summary.totalAssets, total_liabilities: summary.liabilities,
      net_worth: summary.netWorth,
      asset_details: { ...portfolioAssetDetails(summary), _record_kind: 'monthly' },
      liability_details: portfolioLiabilityDetails(summary, debts.liabilities),
    }, { onConflict: 'user_id,snapshot_date' })
    if (saveError) throw saveError
    await timeline.mutate()
    return date
  }

  return {
    ...holdings,
    error,
    saveMonthlyRecord,
    ...summary,
    snapshots: timeline.snapshots,
    snapshotsLoading: timeline.isLoading,
    isLoading,
    refreshQuotes: () => quotes.mutate(),
    quoteLoading: quotes.isLoading || quotes.isValidating,
    quoteWarnings: quotes.data?.warnings ?? [],
    quoteError: quotes.error as Error | undefined,
    quoteSources: quotes.data?.prices ?? {},
  }
}
