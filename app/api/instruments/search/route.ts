import { NextRequest, NextResponse } from 'next/server'
import type { Instrument } from '@/lib/instrument-catalog'

export const dynamic = 'force-dynamic'

// Public, unofficial provider. Local curated suggestions remain available
// when this upstream service is slow, changes its schema or rate-limits us.
const VALID_SYMBOL = /^[A-Z0-9][A-Z0-9.\-^=]{0,15}$/
const VALID_QUERY = /^[\p{L}\p{N}\s.&+\-\/()']{2,64}$/u

type YahooQuote = {
  symbol?: string
  shortname?: string
  longname?: string
  quoteType?: string
  exchDisp?: string
  exchange?: string
  currency?: string
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim()
  if (!VALID_QUERY.test(q)) {
    return NextResponse.json({ results: [] }, { headers: { 'Cache-Control': 'private, max-age=60' } })
  }
  try {
    const url = new URL('https://query2.finance.yahoo.com/v1/finance/search')
    url.searchParams.set('q', q)
    url.searchParams.set('quotesCount', '12')
    url.searchParams.set('newsCount', '0')
    url.searchParams.set('listsCount', '0')
    const response = await fetch(url.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; NWD/1.0)' },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5500),
    })
    if (!response.ok) throw new Error('Search provider temporarily unavailable')
    const data: { quotes?: YahooQuote[] } = await response.json()
    const seen = new Set<string>()
    const results: Instrument[] = []
    for (const quote of data.quotes ?? []) {
      const symbol = (quote.symbol ?? '').trim().toUpperCase()
      const type = (quote.quoteType ?? '').toUpperCase()
      if (!VALID_SYMBOL.test(symbol) || !['EQUITY', 'ETF', 'MUTUALFUND'].includes(type) || seen.has(symbol)) continue
      seen.add(symbol)
      results.push({
        symbol,
        displaySymbol: symbol.replace(/\.(PA|DE|L|AS|MI|SW|TO)$/i, ''),
        name: (quote.shortname || quote.longname || symbol).slice(0, 150),
        category: 'stocks',
        kind: type === 'EQUITY' ? 'Action' : 'ETF',
        exchange: (quote.exchDisp || quote.exchange || '').slice(0, 80),
        currency: quote.currency?.slice(0, 5),
      })
      if (results.length >= 8) break
    }
    return NextResponse.json({ results }, { headers: { 'Cache-Control': 'private, max-age=180' } })
  } catch {
    return NextResponse.json({ results: [], warning: 'Recherche en ligne indisponible : suggestions locales disponibles.' },
      { headers: { 'Cache-Control': 'private, max-age=30' } })
  }
}
