import type { Asset, AssetCategory, AssetDetails, Liability, LiabilityDetails, NetWorthSnapshot } from '@/lib/types'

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
  const fallback = asset.pricing_mode === 'market' ? safe(asset.value) || safe(asset.allocated_value) : safe(asset.value)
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

// The monthly record is an observation of the portfolio, not another deposit.
// Never overwrite a historical manual baseline on the first day of a month.
export function monthlyRecordDate(snapshots: NetWorthSnapshot[], today: string): string {
  const month = today.slice(0, 7)
  const existing = snapshots.find(s => s.snapshot_date.startsWith(month + '-') &&
    s.is_automatic && s.asset_details?._record_kind === 'monthly')
  if (existing) return existing.snapshot_date
  const first = month + '-01'
  if (!snapshots.some(s => s.snapshot_date === first && !s.is_automatic)) return first
  if (!snapshots.some(s => s.snapshot_date === today && !s.is_automatic)) return today
  throw new Error('Un relevé historique existe déjà à cette date. Tu peux enregistrer le mois à partir du lendemain.')
}

export function portfolioAssetDetails(summary: PortfolioSummary): AssetDetails {
  const historic = summary.anchor?.asset_details
  const categories = summary.categories
  // Only preserve legacy subcategory detail to the extent it is still included
  // in the actual portfolio. Unclassified positions go to Autres.
  const share = (value: number | undefined, category: AssetCategory) =>
    categories[category].baseline > 0
      ? safe(value) * categories[category].remainder / categories[category].baseline : 0
  const named = (category: AssetCategory, pattern: RegExp, excluded?: RegExp) => summary.positions
    .filter(p => p.category === category && pattern.test(p.name) && !excluded?.test(p.name)).reduce((sum, p) => sum + p.current_value, 0)
  const details: AssetDetails = {
    immobilier: categories.real_estate.total,
    cto: categories.stocks.total,
    livrets: categories.cash.total,
    cryptos: categories.crypto.total,
    voiture: share(historic?.voiture, 'other') + named('other', /voiture|automobile/i),
    montres: share(historic?.montres, 'collection') + named('collection', /montre/i, /(?:cartes?|jeux?) pok[eé]mon/i),
    cartesPokemon: share(historic?.cartesPokemon, 'collection') + named('collection', /cartes? pok[eé]mon/i),
    jeuxPokemon: share(historic?.jeuxPokemon, 'collection') + named('collection', /jeux? pok[eé]mon/i, /cartes? pok[eé]mon/i),
    autres: 0,
  }
  details.autres = Math.max(0, summary.totalAssets - Object.values(details).reduce((sum, v) => sum + v, 0))
  return details
}

export function manualBalance(current: number, input: string, delta: boolean): number {
  const normalized = input.trim().replace(',', '.')
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return NaN
  const value = Number(normalized)
  if (!Number.isFinite(value)) return NaN
  const result = Math.round((delta ? current + value : value) * 100) / 100
  return result >= 0 ? result : NaN
}

// Monthly analysis uses explicit observations, never a later automatic daily
// observation from before a balance correction.
export function monthlyRecords(snapshots: NetWorthSnapshot[]): NetWorthSnapshot[] {
  const byMonth = new Map<string, NetWorthSnapshot>()
  for (const snapshot of [...snapshots].sort((a,b) => a.snapshot_date.localeCompare(b.snapshot_date))) {
    const recorded = snapshot.asset_details?._record_kind === 'monthly'
    if (snapshot.is_automatic && !recorded) continue
    const month = snapshot.snapshot_date.slice(0,7)
    const previous = byMonth.get(month)
    if (!previous || recorded || previous.asset_details?._record_kind !== 'monthly') byMonth.set(month, snapshot)
  }
  return [...byMonth.values()]
}

export function portfolioLiabilityDetails(summary: PortfolioSummary, liabilities: Liability[]): LiabilityDetails {
  const details: LiabilityDetails = { creditImmobilier: 0, creditConsommation: 0, cartesCredit: 0, autres: 0 }
  if (liabilities.length) {
    for (const debt of liabilities) {
      const field = debt.category === 'mortgage' ? 'creditImmobilier' :
        debt.category === 'credit_card' ? 'cartesCredit' :
        debt.category === 'car' || debt.category === 'personal' ? 'creditConsommation' : 'autres'
      details[field] += safe(debt.value)
    }
  } else {
    const historic = summary.anchor?.liability_details
    for (const field of Object.keys(details) as (keyof LiabilityDetails)[]) details[field] = safe(historic?.[field])
  }
  details.autres += Math.max(0, summary.liabilities - Object.values(details).reduce((sum, v) => sum + v, 0))
  return details
}
