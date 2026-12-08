import test from 'node:test'
import assert from 'node:assert/strict'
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
