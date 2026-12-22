import type { AssetCategory } from './types'

export type AssetIdentity =
  | 'btc' | 'sol' | 'eth' | 'usd' | 'eur' | 'usdc' | 'usdt'
  | 'xrp' | 'ada' | 'avax' | 'doge' | 'revolut' | 'n26' | 'boursobank'
  | 'trade-republic' | 'nvidia' | 'google' | 'apple' | 'microsoft' | 'amazon' | 'bnp'

type AssetIdentityInput = {
  name: string
  symbol?: string | null
  category: AssetCategory
}

const cryptoSymbols: Record<string, AssetIdentity> = {
  BTC: 'btc', XBT: 'btc', SOL: 'sol', ETH: 'eth', USDC: 'usdc', USDT: 'usdt',
  XRP: 'xrp', ADA: 'ada', AVAX: 'avax', DOGE: 'doge',
}
const equitySymbols: Record<string, AssetIdentity> = {
  NVDA: 'nvidia', GOOG: 'google', GOOGL: 'google', AAPL: 'apple',
  MSFT: 'microsoft', AMZN: 'amazon', 'ESE.PA': 'bnp', ESE: 'bnp', ESEE: 'bnp',
}

// Match the instrument itself, never a quote currency such as NVDA's USD.
export function assetIdentity({ name, symbol, category }: AssetIdentityInput): AssetIdentity | null {
  const ticker = (symbol ?? '').trim().toUpperCase()
  const label = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

  if (category === 'crypto') {
    const base = ticker.replace(/[-/](USD|EUR|USDT|USDC)$/, '')
    if (cryptoSymbols[base]) return cryptoSymbols[base]
    if (/\b(bitcoin|btc|xbt)\b/.test(label)) return 'btc'
    if (/\b(solana|sol)\b/.test(label)) return 'sol'
    if (/\b(ethereum|eth)\b/.test(label)) return 'eth'
    if (/\b(usdc|usd coin)\b/.test(label)) return 'usdc'
    if (/\b(usdt|tether)\b/.test(label)) return 'usdt'
    if (/\b(xrp|ripple)\b/.test(label)) return 'xrp'
    if (/\b(ada|cardano)\b/.test(label)) return 'ada'
    if (/\b(avax|avalanche)\b/.test(label)) return 'avax'
    if (/\b(doge|dogecoin)\b/.test(label)) return 'doge'
  }
  if (category === 'stocks') {
    if (equitySymbols[ticker]) return equitySymbols[ticker]
    if (/\b(nvidia|nvda)\b/.test(label)) return 'nvidia'
    if (/\b(google|alphabet|googl?)\b/.test(label)) return 'google'
    if (/\b(apple|aapl)\b/.test(label)) return 'apple'
    if (/\b(microsoft|msft)\b/.test(label)) return 'microsoft'
    if (/\b(amazon|amzn)\b/.test(label)) return 'amazon'
    if (/\bbnp paribas\b|\besee?\b/.test(label)) return 'bnp'
    return null
  }
  if (category === 'cash' || category === 'other') {
    if (/\brevolut\b/.test(label)) return 'revolut'
    if (/\bn26\b/.test(label)) return 'n26'
    if (/\b(boursobank|boursorama)\b/.test(label)) return 'boursobank'
    if (/\btrade republic\b/.test(label)) return 'trade-republic'
  }
  if (category === 'cash' || category === 'crypto' || category === 'other') {
    if (ticker === 'USDC' || /\b(usdc|usd coin)\b/.test(label)) return 'usdc'
    if (ticker === 'USDT' || /\b(usdt|tether)\b/.test(label)) return 'usdt'
    if (ticker === 'USD' || /\b(usd|dollars?)\b/.test(label) || label === '$') return 'usd'
    if (ticker === 'EUR' || /\b(eur|euros?)\b/.test(label) || label === '€') return 'eur'
  }
  return null
}
