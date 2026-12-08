import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_FORECAST, projectForecast, suggestMonthlyContribution, forecastTimeline, forecastAllocation } from '../lib/forecast.ts'

const zero = { netWorth: 0, stocks:0, crypto:0, cash:0 }
test('no saving and zero returns preserves starting wealth', () => {
  const result = projectForecast({ netWorth: 19000, stocks: 500, crypto: 3000, cash:2000 },
    { ...DEFAULT_FORECAST, stocksReturnPct:0, cryptoReturnPct:0, cashReturnPct:0, horizonYears:2 }, 'central', new Date('2026-01-01'))
  assert.equal(result.final.nominal,19000)
  assert.equal(result.totalContributed,0)
})
test('contributions arrive once a month and cross milestones', () => {
  const result = projectForecast(zero, { ...DEFAULT_FORECAST, savingsMonthly:1000, stocksSharePct:0, cryptoSharePct:0, cashSharePct:100,
    stocksReturnPct:0, cryptoReturnPct:0, cashReturnPct:0, horizonYears:2 }, 'central', new Date('2026-01-01'))
  assert.equal(result.final.nominal,24000)
  assert.equal(result.crossings[10000],10)
  assert.equal(result.crossings[25000],null)
})
test('salary less expenses caps actual saving', () => {
  const result = projectForecast(zero,{...DEFAULT_FORECAST, salaryMonthly:2000, expensesMonthly:1800,
    savingsMonthly:500, salaryGrowthPct:0, expenseGrowthPct:0, savingsGrowthPct:0,
    stocksSharePct:0, cryptoSharePct:0, cashSharePct:100, stocksReturnPct:0, cryptoReturnPct:0, cashReturnPct:0, horizonYears:1})
  assert.equal(result.final.nominal,2400)
})
test('inflation produces real purchasing power less than nominal for positive inflation', () => {
  const result = projectForecast({netWorth:100000,stocks:0,crypto:0,cash:100000},
    {...DEFAULT_FORECAST,cashReturnPct:0,stocksReturnPct:0,cryptoReturnPct:0,inflationPct:2,horizonYears:1})
  assert.ok(result.final.real < result.final.nominal)
})
test('persistence inputs are sanitized and contributions cannot be negative', () => {
  const result = projectForecast(zero, {...DEFAULT_FORECAST, savingsMonthly:-50, horizonYears:1})
  assert.equal(result.totalContributed,0)
})
test('required savings solver finds 10000 EUR within one year', () => {
  const s={...DEFAULT_FORECAST, horizonYears:1, stocksSharePct:0, cryptoSharePct:0, cashSharePct:100,
    stocksReturnPct:0,cryptoReturnPct:0,cashReturnPct:0}
  const monthly=suggestMonthlyContribution(zero,s,10000)
  assert.ok(monthly !== null && monthly >= 833 && monthly <= 834)
})

test('the 12-month view shows each month including today', () => {
  const simulation = projectForecast(zero, {
    ...DEFAULT_FORECAST, savingsMonthly: 100, stocksSharePct: 0, cryptoSharePct: 0,
    cashSharePct: 100, stocksReturnPct: 0, cryptoReturnPct: 0, cashReturnPct: 0,
    horizonYears: 10,
  }, 'central', new Date('2026-12-01'))
  const months = forecastTimeline(simulation, 'monthly', 12)
  assert.equal(months.length, 13)
  assert.equal(months[0].month, 0)
  assert.equal(months.at(-1).month, 12)
  assert.equal(months.at(-1).nominal, 1200)
})
test('yearly view uses exactly the same projection at month 12 and beyond', () => {
  const simulation = projectForecast(zero, {
    ...DEFAULT_FORECAST, savingsMonthly: 100, stocksSharePct: 0, cryptoSharePct: 0,
    cashSharePct: 100, stocksReturnPct: 0, cryptoReturnPct: 0, cashReturnPct: 0,
    horizonYears: 10,
  }, 'central', new Date('2026-12-01'))
  const yearly = forecastTimeline(simulation, 'yearly', 10)
  const monthly = forecastTimeline(simulation, 'monthly', 24)
  assert.equal(yearly.length, 11)
  assert.equal(yearly[1].month, 12)
  assert.equal(yearly[1].nominal, monthly[12].nominal)
  assert.equal(yearly[2].nominal, monthly[24].nominal)
  assert.equal(yearly[10].nominal, 12000)
})


test('donut uses the selected 6 and 12 month portfolio projections, never the starting balances', () => {
  const simulation = projectForecast(
    { netWorth: 20000, stocks: 3000, crypto: 2000, cash: 4000 },
    {
      ...DEFAULT_FORECAST,
      savingsMonthly: 1000, stocksSharePct: 50, cryptoSharePct: 25, cashSharePct: 25,
      stocksReturnPct: 0, cryptoReturnPct: 0, cashReturnPct: 0, horizonYears: 2,
    },
    'central',
    new Date('2026-12-01')
  )
  const six = forecastAllocation(simulation.points[6])
  const twelve = forecastAllocation(simulation.points[12])
  assert.equal(six.total, 15000)
  assert.equal(twelve.total, 21000)
  assert.deepEqual(six.slices.map(x => x.value), [6000, 3500, 5500])
  assert.deepEqual(twelve.slices.map(x => x.value), [9000, 5000, 7000])
  assert.equal(simulation.points[6].nominal - six.total, 11000)
  assert.ok(Math.abs(six.slices.reduce((sum,x)=>sum+x.percent,0)-100) < 1e-10)
})

test('donut excludes liabilities, handles empty holdings and adjusts for inflation', () => {
  const empty = forecastAllocation({ stocks: 0, crypto: 0, cash: 0 })
  assert.equal(empty.total, 0)
  assert.ok(empty.slices.every(x => x.percent === 0))
  const scenario = forecastAllocation({ stocks: 4000, crypto: 1000, cash: 5000 }, 1.25)
  assert.equal(scenario.total, 8000)
  assert.deepEqual(scenario.slices.map(x=>x.percent), [40,10,50])
  const invalid = forecastAllocation({ stocks: -20, crypto: Number.NaN, cash: 2000 })
  assert.equal(invalid.total, 2000)
  assert.deepEqual(invalid.slices.map(x=>x.value), [0,0,2000])
})
