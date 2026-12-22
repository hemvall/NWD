import test from 'node:test'
import assert from 'node:assert/strict'
import { assetIdentity } from '../lib/asset-identity.ts'
import { knownInstrument, searchCatalogue, instrumentNotes } from '../lib/instrument-catalog.ts'

test('ISIN, WKN and ESEE all resolve to the same Euronext Paris ETF', () => {
  for (const search of ['FR0011550185', 'A1W4DP', 'ESEE', 'ESE', 's&p 500', 'BNP Paribas Easy']) {
    assert.equal(searchCatalogue(search, 'stocks')[0]?.symbol, 'ESE.PA', search)
  }
})
test('ESE.PA is the valid Yahoo Finance symbol, not the ESEE exchange alias', () => {
  assert.equal(knownInstrument('ESE.PA')?.isin, 'FR0011550185')
  assert.match(instrumentNotes(knownInstrument('ESE.PA')), /ISIN : FR0011550185/)
})
test('cryptocurrency results do not leak into equity search', () => {
  assert.equal(searchCatalogue('SOL', 'stocks').some(x => x.symbol === 'SOL'), false)
  assert.equal(searchCatalogue('solana', 'crypto')[0]?.symbol, 'SOL')
})
test('empty search shows curated first choices', () => {
  assert.equal(searchCatalogue('', 'stocks')[0]?.symbol, 'ESE.PA')
  assert.ok(searchCatalogue('nvidia', 'stocks').some(x => x.symbol === 'NVDA'))
})

test('asset icons recognize names, currencies, and ticker pairs', () => {
  for (const [asset, expected] of [
    [{name:'Bitcoin', symbol:'BTC-USD', category:'crypto'}, 'btc'],
    [{name:'SOL', category:'crypto'}, 'sol'],
    [{name:'USD Coin', category:'crypto'}, 'usdc'],
    [{name:'Tether USD', category:'crypto'}, 'usdt'],
    [{name:'USD', category:'cash'}, 'usd'],
    [{name:'Dollar américain', category:'cash'}, 'usd'],
    [{name:'REVOLUT', category:'cash'}, 'revolut'],
    [{name:'Revolut USD', category:'cash'}, 'revolut'],
    [{name:'NVIDIA', symbol:'NVDA', category:'stocks'}, 'nvidia'],
    [{name:'Alphabet', symbol:'GOOGL', category:'stocks'}, 'google'],
    [{name:'Unknown holding', symbol:'SOL', category:'stocks'}, null],
    [{name:'USD-denominated ETF', category:'stocks'}, null],
    [{name:'Console', category:'collection'}, null],
  ]) assert.equal(assetIdentity(asset), expected, asset.name)
})
