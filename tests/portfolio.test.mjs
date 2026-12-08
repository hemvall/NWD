import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPortfolio, manualAnchor } from '../lib/portfolio.ts'

const original = {
  id:'manual-1',user_id:'u1',snapshot_date:'2026-11-01',
  total_assets:19310,total_liabilities:0,net_worth:19310,is_automatic:false,
  asset_details:{ cto:460, cryptos:4200, livrets:2000,
    immobilier:0, voiture:8000, montres:700, cartesPokemon:1950, jeuxPokemon:2000, autres:0 },
}
const holding = (id,category,value,allocated_value,more={}) =>
  ({id,user_id:'u1',name:id,category,value,allocated_value,created_at:'2026-12-01',
    updated_at:'2026-12-01',pricing_mode:'manual',...more})

test('portfolios include the historical base even when no holdings have been allocated',() => {
  const x = buildPortfolio([], [original], 0)
  assert.equal(x.totalAssets,19310)
  assert.equal(x.categories.crypto.total,4200)
  assert.equal(x.categories.cash.total,2000)
})

test('a same-value allocation never increases the total patrimony',() => {
  const x = buildPortfolio([holding('BTC','crypto',1000,1000)], [original],0)
  assert.equal(x.totalAssets,19310)
  assert.equal(x.categories.crypto.remainder,3200)
  assert.equal(x.categories.crypto.total,4200)
})

test('a market movement changes total assets only by the difference versus allocation',() => {
  const x = buildPortfolio([
    holding('BTC','crypto',0,2000,{symbol:'BTC',quantity:0.5,pricing_mode:'market'}),
  ], [original], 0, {'crypto:BTC':{price_eur:5000,updated_at:new Date().toISOString()}})
  assert.equal(x.totalAssets,19810)
  assert.equal(x.categories.crypto.total,4700)
})

test('if the quote source fails, the inherited allocation is retained instead of zeroed',() => {
  const x = buildPortfolio([
    holding('BTC','crypto',0,2000,{symbol:'BTC',quantity:0.1,pricing_mode:'market'}),
  ], [original], 0)
  assert.equal(x.totalAssets,19310)
  assert.equal(x.positions[0].is_stale,true)
})

test('new unallocated money increases net worth once',() => {
  const x = buildPortfolio([holding('Livret B','cash',500,0)], [original], 120)
  assert.equal(x.totalAssets,19810)
  assert.equal(x.netWorth,19690)
})

test('automatic snapshots never replace the original manual allocation anchor',() => {
  const auto = {...original,id:'auto',snapshot_date:'2026-12-08',
    is_automatic:true,total_assets:23000,net_worth:23000}
  assert.equal(manualAnchor([original,auto])?.id,'manual-1')
  assert.equal(buildPortfolio([], [original,auto],0).totalAssets,19310)
})

test('allocation overflow is clamped at the category reserve',() => {
  const x = buildPortfolio([holding('Over','stocks',600,600)],[original],0)
  assert.equal(x.categories.stocks.remainder,0)
  assert.equal(x.totalAssets,19310-460+600)
})
