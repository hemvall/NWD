import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
type Quote = { price_eur: number; updated_at: string; source: string }
const CRYPTO: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', XRP: 'ripple',
  ADA: 'cardano', DOGE: 'dogecoin', AVAX: 'avalanche-2', LINK: 'chainlink',
  DOT: 'polkadot', LTC: 'litecoin', UNI: 'uniswap', BNB: 'binancecoin',
}
const VALID_STOCK = /^[A-Z0-9][A-Z0-9.\-^]{0,15}$/
const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, max-age=60' } })

async function cryptoPrices(symbols: string[]): Promise<Record<string, Quote>> {
  const valid = symbols.filter(s => CRYPTO[s])
  if (!valid.length) return {}
  const ids = [...new Set(valid.map(s => CRYPTO[s]))]
  const url = new URL('https://api.coingecko.com/api/v3/simple/price')
  url.searchParams.set('ids', ids.join(','))
  url.searchParams.set('vs_currencies', 'eur')
  url.searchParams.set('include_last_updated_at', 'true')
  const headers: Record<string,string> = { Accept: 'application/json' }
  if (process.env.COINGECKO_DEMO_API_KEY) headers['x-cg-demo-api-key'] = process.env.COINGECKO_DEMO_API_KEY
  const res = await fetch(url.toString(), { headers, next: { revalidate: 300 }, signal: AbortSignal.timeout(7000) })
  if (!res.ok) throw new Error('CoinGecko ' + res.status)
  const body: Record<string, { eur?: number; last_updated_at?: number }> = await res.json()
  const result: Record<string, Quote> = {}
  for (const symbol of valid) {
    const p = body[CRYPTO[symbol]]
    if (p && Number.isFinite(p.eur) && (p.eur ?? 0) > 0) {
      result['crypto:' + symbol] = {
        price_eur: p.eur!,
        updated_at: p.last_updated_at ? new Date(p.last_updated_at * 1000).toISOString() : new Date().toISOString(),
        source: 'CoinGecko',
      }
    }
  }
  return result
}

async function usdToEur(): Promise<number> {
  const res = await fetch('https://api.frankfurter.dev/v2/rate/USD/EUR',
    { next: { revalidate: 3600 }, signal: AbortSignal.timeout(7000) })
  if (!res.ok) throw new Error('FX rate unavailable')
  const data: { rate?: number } = await res.json()
  if (!Number.isFinite(data.rate) || (data.rate ?? 0) <= 0) throw new Error('Invalid FX rate')
  return data.rate!
}

async function stockPrice(symbol: string, rate: number): Promise<Quote | null> {
  // Yahoo Chart is an unofficial public endpoint. A failed/rate-limited query
  // is never replaced with an invented price.
  const url = 'https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(symbol) + '?interval=1d&range=5d'
  const response = await fetch(url, {
    headers: { 'User-Agent': 'NWD-PersonalFinance/1.0', Accept: 'application/json' },
    next: { revalidate: 900 }, signal: AbortSignal.timeout(7500),
  })
  if (!response.ok) return null
  const data = await response.json()
  const result = data?.chart?.result?.[0]
  const meta = result?.meta
  const currency = String(meta?.currency ?? '').toUpperCase()
  const value = Number(meta?.regularMarketPrice)
  if (!Number.isFinite(value) || value <= 0 || !['USD','EUR'].includes(currency)) return null
  const rawTimestamp = Number(meta?.regularMarketTime)
  return {
    price_eur: currency === 'USD' ? value * rate : value,
    updated_at: rawTimestamp > 0 ? new Date(rawTimestamp * 1000).toISOString() : new Date().toISOString(),
    source: 'Yahoo Finance (non officiel)' + (currency === 'USD' ? ' · Frankfurter FX' : ''),
  }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const stocks = [...new Set((params.get('stocks') ?? '').toUpperCase().split(',').filter(Boolean))]
  const crypto = [...new Set((params.get('crypto') ?? '').toUpperCase().split(',').filter(Boolean))]
  if (stocks.length + crypto.length > 25 ||
      stocks.some(s => !VALID_STOCK.test(s)) || crypto.some(s => !/^[A-Z0-9]{2,12}$/.test(s))) {
    return json({ error: 'Invalid symbol list (max 25)' }, 400)
  }
  const prices: Record<string, Quote> = {}
  const warnings: string[] = []
  if (crypto.length) {
    try { Object.assign(prices, await cryptoPrices(crypto)) }
    catch { warnings.push('Cours crypto indisponibles') }
  }
  if (stocks.length) {
    try {
      const rate = await usdToEur()
      const results = await Promise.all(stocks.map(async symbol => {
        try { return await stockPrice(symbol, rate) } catch { return null }
      }))
      results.forEach((value,i) => { if (value) prices['stocks:' + stocks[i]] = value })
    } catch { warnings.push('Cours boursiers / taux de change indisponibles') }
  }
  const unresolved = [
    ...stocks.filter(s => !prices['stocks:' + s]).map(s => 'stocks:' + s),
    ...crypto.filter(s => !prices['crypto:' + s]).map(s => 'crypto:' + s),
  ]
  if (unresolved.length) warnings.push('Cours manquants : ' + unresolved.join(', '))
  return json({ prices, warnings, checked_at: new Date().toISOString() })
}
