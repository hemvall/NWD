import type { Asset, AssetCategory, AssetDetails, NetWorthSnapshot } from '@/lib/types'

export type PricedPosition = Asset & {
  current_value: number
  unit_price_eur: number | null
  quote_time: string | null
  is_stale: boolean
}

export type PortfolioSummary = {
  anchor: NetWorthSnapshot | null
  positions: PricedPosition[]
  categories: Record<AssetCategory, { baseline: number; allocated: number; remainder: number; positions: number; total: number }>
  totalAssets: number
  reservedAssets: number
  liabilities: number
  netWorth: number
}

export const CATEGORY_LABELS: Record<AssetCategory, string> = {
  stocks: 'Bourse & ETF', crypto: 'Crypto', cash: 'Épargne',
  real_estate: 'Immobilier', retirement: 'Retraite', collection: 'Collection', other: 'Autres',
}
export const CATEGORY_ORDER: AssetCategory[] = ['stocks', 'crypto', 'cash', 'real_estate', 'collection', 'retirement', 'other']
const safe = (value: unknown) => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0

export function manualAnchor(snapshots: NetWorthSnapshot[]): NetWorthSnapshot | null {
  const eligible = snapshots.filter(s => !s.is_automatic)
  return [...eligible].sort((a,b) => b.snapshot_date.localeCompare(a.snapshot_date))[0] ?? null
}

export function historicalBucket(details: AssetDetails | null | undefined, category: AssetCategory): number {
  if (!details) return 0
  switch (category) {
    case 'stocks': return safe(details.cto)
    case 'crypto': return safe(details.cryptos)
    case 'cash': return safe(details.livrets)
    case 'real_estate': return safe(details.immobilier)
    case 'collection': return safe(details.montres) + safe(details.cartesPokemon) + safe(details.jeuxPokemon)
    case 'retirement': return 0
    case 'other': return safe(details.autres) + safe(details.voiture)
  }
}

export function resolvePosition(asset: Asset, quotes: Record<string, { price_eur: number; updated_at: string }> = {}): PricedPosition {
  const key = asset.category + ':' + (asset.symbol ?? '').toUpperCase()
  const quote = quotes[key]
  const hasValidQuote = quote && Number.isFinite(quote.price_eur) && quote.price_eur > 0
  const cachedPrice = asset.price_eur != null && Number(asset.price_eur) > 0 ? Number(asset.price_eur) : null
  const price = asset.pricing_mode === 'market'
    ? (hasValidQuote ? quote.price_eur : cachedPrice) : null
  const quantity = safe(asset.quantity)
  const fallback = safe(asset.value) || safe(asset.allocated_value)
  // Never turn a previously counted allocation into zero solely because
  // a price source is offline. The fallback is an existing declared amount.
  const value = asset.pricing_mode === 'market' && price !== null && quantity > 0
    ? quantity * price : fallback
  const time = hasValidQuote ? quote.updated_at : asset.quote_updated_at ?? null
  const isStale = asset.pricing_mode === 'market' && (!time || Date.now() - new Date(time).getTime() > 24 * 60 * 60 * 1000)
  return { ...asset, current_value: value, unit_price_eur: price, quote_time: time, is_stale: isStale }
}

export function buildPortfolio(
  assets: Asset[],
  snapshots: NetWorthSnapshot[],
  liabilities: number,
  quotes: Record<string, { price_eur: number; updated_at: string }> = {},
): PortfolioSummary {
  const anchor = manualAnchor(snapshots)
  const positions = assets.map(a => resolvePosition(a, quotes))
  const categories = {} as PortfolioSummary['categories']
  let assigned = 0
  let total = 0
  for (const cat of CATEGORY_ORDER) {
    const base = historicalBucket(anchor?.asset_details, cat)
    const matching = positions.filter(a => a.category === cat)
    const allocated = matching.reduce((sum,a) => sum + safe(a.allocated_value), 0)
    const current = matching.reduce((sum,a) => sum + a.current_value, 0)
    const remainder = Math.max(0, base - allocated)
    assigned += Math.min(base, allocated)
    total += current
    categories[cat] = { baseline: base, allocated, remainder, positions: current, total: current + remainder }
  }
  // Manual snapshots are the source of truth for the unallocated historical
  // amount. Each allocation replaces, rather than adds to, that baseline.
  const baseline = safe(anchor?.total_assets)
  const reservedAssets = Math.max(0, baseline - assigned)
  const totalAssets = reservedAssets + total
  return {
    anchor, positions, categories, totalAssets, reservedAssets,
    liabilities, netWorth: totalAssets - liabilities,
  }
}
