export type Instrument = {
  symbol: string
  displaySymbol: string
  name: string
  category: 'stocks' | 'crypto'
  kind: 'ETF' | 'Action' | 'Crypto'
  isin?: string
  wkn?: string
  issuer?: string
  exchange?: string
  currency?: string
  benchmark?: string
  replication?: string
  aliases?: string[]
}

// This small offline catalogue is deliberately curated. Search results from
// the third-party source are displayed separately and are never invented.
export const INSTRUMENTS: Instrument[] = [
  {
    symbol: 'ESE.PA',
    displaySymbol: 'ESE',
    name: 'BNP Paribas Easy S&P 500 UCITS ETF EUR C',
    category: 'stocks', kind: 'ETF',
    isin: 'FR0011550185', wkn: 'A1W4DP', issuer: 'BNP Paribas',
    exchange: 'Euronext Paris', currency: 'EUR',
    benchmark: 'S&P 500 Net Return', replication: 'Swap',
    aliases: ['ESEE', 'ESE', 'S&P 500', 'S P 500', 'BNP Easy', 'BNP Paribas Easy S&P 500'],
  },
  { symbol: 'NVDA', displaySymbol: 'NVDA', name: 'NVIDIA', category: 'stocks', kind: 'Action', exchange: 'NASDAQ', currency: 'USD' },
  { symbol: 'GOOG', displaySymbol: 'GOOG', name: 'Alphabet (Google) - classe C', category: 'stocks', kind: 'Action', exchange: 'NASDAQ', currency: 'USD', aliases: ['Google'] },
  { symbol: 'GOOGL', displaySymbol: 'GOOGL', name: 'Alphabet (Google) - classe A', category: 'stocks', kind: 'Action', exchange: 'NASDAQ', currency: 'USD', aliases: ['Google'] },
  { symbol: 'AAPL', displaySymbol: 'AAPL', name: 'Apple', category: 'stocks', kind: 'Action', exchange: 'NASDAQ', currency: 'USD' },
  { symbol: 'MSFT', displaySymbol: 'MSFT', name: 'Microsoft', category: 'stocks', kind: 'Action', exchange: 'NASDAQ', currency: 'USD' },
  { symbol: 'AMZN', displaySymbol: 'AMZN', name: 'Amazon', category: 'stocks', kind: 'Action', exchange: 'NASDAQ', currency: 'USD' },
  { symbol: 'BTC', displaySymbol: 'BTC', name: 'Bitcoin', category: 'crypto', kind: 'Crypto', currency: 'EUR' },
  { symbol: 'SOL', displaySymbol: 'SOL', name: 'Solana', category: 'crypto', kind: 'Crypto', currency: 'EUR' },
  { symbol: 'ETH', displaySymbol: 'ETH', name: 'Ethereum', category: 'crypto', kind: 'Crypto', currency: 'EUR' },
  { symbol: 'XRP', displaySymbol: 'XRP', name: 'XRP', category: 'crypto', kind: 'Crypto', currency: 'EUR' },
  { symbol: 'ADA', displaySymbol: 'ADA', name: 'Cardano', category: 'crypto', kind: 'Crypto', currency: 'EUR' },
  { symbol: 'AVAX', displaySymbol: 'AVAX', name: 'Avalanche', category: 'crypto', kind: 'Crypto', currency: 'EUR' },
]

function normalise(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '')
}

export function searchCatalogue(query: string, category: 'stocks' | 'crypto'): Instrument[] {
  const candidates = INSTRUMENTS.filter(item => item.category === category)
  const term = normalise(query.trim())
  if (!term) return candidates.slice(0, 7)
  return candidates.filter(item => [
    item.symbol, item.displaySymbol, item.name, item.isin ?? '', item.wkn ?? '',
    item.issuer ?? '', item.benchmark ?? '', ...(item.aliases ?? []),
  ].some(value => normalise(value).includes(term))).slice(0, 8)
}

export function knownInstrument(symbol: string): Instrument | undefined {
  return INSTRUMENTS.find(item => item.symbol.toUpperCase() === symbol.toUpperCase() || item.displaySymbol.toUpperCase() === symbol.toUpperCase())
}

export function instrumentNotes(instrument: Instrument): string {
  return [
    instrument.isin ? 'ISIN : ' + instrument.isin : null,
    instrument.wkn ? 'WKN : ' + instrument.wkn : null,
    instrument.issuer ? 'Émetteur : ' + instrument.issuer : null,
    instrument.benchmark ? 'Indice : ' + instrument.benchmark : null,
    instrument.exchange ? 'Bourse : ' + instrument.exchange : null,
    instrument.currency ? 'Devise : ' + instrument.currency : null,
    instrument.replication ? 'Réplication : ' + instrument.replication : null,
  ].filter(Boolean).join('\n')
}
