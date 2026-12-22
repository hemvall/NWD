import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPortfolio, manualAnchor, monthlyRecordDate, portfolioAssetDetails, manualBalance, monthlyRecords } from '../lib/portfolio.ts'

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

test('a monthly observation does not add the deposited money again', () => {
  const assets = [holding('REVOLUT','cash',3800,2000)]
  const before = buildPortfolio(assets, [original], 0)
  assert.equal(before.categories.cash.total, 3800)
  const date = monthlyRecordDate([original], '2026-12-22')
  assert.equal(date, '2026-12-01')
  const record = {...original, id:'month', snapshot_date:date, is_automatic:true,
    total_assets:before.totalAssets, net_worth:before.netWorth,
    asset_details:{...portfolioAssetDetails(before), _record_kind:'monthly'}}
  const after = buildPortfolio(assets, [original,record], 0)
  assert.equal(after.totalAssets, before.totalAssets)
  assert.equal(after.categories.cash.total, 3800)
  assert.equal(monthlyRecordDate([original,record], '2026-12-29'), date)
})
test('historical balance may be corrected to zero without resurrecting it', () => {
  const assets = [holding('REVOLUT','cash',3600,0), holding('Épargne historique','cash',0,2000)]
  const result = buildPortfolio(assets,[original],0)
  assert.equal(result.categories.cash.remainder,0)
  assert.equal(result.categories.cash.total,3600)
  assert.equal(result.positions[1].current_value,0)
})
test('direct balances and signed changes are distinct and never go negative', () => {
  assert.equal(manualBalance(1800,'+1800',true),3600)
  assert.equal(manualBalance(1800,'3600',false),3600)
  assert.equal(manualBalance(1800,'-200,25',true),1599.75)
  assert.equal(manualBalance(1800,'0',false),0)
  assert.equal(Number.isNaN(manualBalance(1800,'-1801',true)),true)
  assert.equal(Number.isNaN(manualBalance(1800,'',false)),true)
})
test('monthly record avoids overwriting the old historical baseline', () => {
  const existing = {...original,snapshot_date:'2026-12-01'}
  assert.equal(monthlyRecordDate([existing], '2026-12-22'),'2026-12-22')
})
test('snapshot details include current holdings, not just historical category amounts', () => {
  const x = buildPortfolio([holding('Revolut','cash',3800,2000),holding('Montre','collection',1000,700)], [original],0)
  const details = portfolioAssetDetails(x)
  assert.equal(details.livrets,3800)
  assert.ok(Math.abs(Object.values(details).reduce((a,b)=>a+b,0)-x.totalAssets) < 0.000001)
})

test('monthly analyses use the explicit record rather than a stale daily observation', () => {
  const month = {...original, id:'month', snapshot_date:'2026-12-01',
    is_automatic:true, asset_details:{...original.asset_details, _record_kind:'monthly'}}
  const daily = {...original, id:'daily', snapshot_date:'2026-12-22', is_automatic:true}
  assert.deepEqual(monthlyRecords([original, month, daily]).map(s=>s.id), ['manual-1','month'])
})
