export type ScenarioKey = 'prudent' | 'central' | 'dynamic'
export interface ForecastSettings {
  salaryMonthly: number
  expensesMonthly: number
  savingsMonthly: number
  salaryGrowthPct: number
  expenseGrowthPct: number
  savingsGrowthPct: number
  stocksSharePct: number
  cryptoSharePct: number
  cashSharePct: number
  stocksReturnPct: number
  cryptoReturnPct: number
  cashReturnPct: number
  inflationPct: number
  horizonYears: number
  goalAmount: number
}
export interface ForecastStart {
  netWorth: number
  stocks: number
  crypto: number
  cash: number
}
export interface ForecastPoint {
  month: number
  year: number
  label: string
  stocks: number
  crypto: number
  cash: number
  otherNet: number
  nominal: number
  real: number
  contributed: number
  income: number
  expenses: number
  monthlyContribution: number
}
export interface ForecastResult {
  points: ForecastPoint[]
  yearly: ForecastPoint[]
  crossings: Record<number, number | null>
  totalContributed: number
  final: ForecastPoint
  nominalGrowth: number
}
export const DEFAULT_FORECAST: ForecastSettings = {
  salaryMonthly: 0,
  expensesMonthly: 0,
  savingsMonthly: 0,
  salaryGrowthPct: 2,
  expenseGrowthPct: 2,
  savingsGrowthPct: 0,
  stocksSharePct: 60,
  cryptoSharePct: 10,
  cashSharePct: 30,
  stocksReturnPct: 5,
  cryptoReturnPct: 0,
  cashReturnPct: 1.5,
  inflationPct: 2,
  horizonYears: 15,
  goalAmount: 0,
}
export const STANDARD_MILESTONES = [10000, 25000, 50000, 75000, 100000, 150000, 250000, 500000, 1000000]
const limit = (v: unknown, min: number, max: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback

export function cleanForecastSettings(raw?: Partial<ForecastSettings> | null): ForecastSettings {
  const x = raw ?? {}
  return {
    salaryMonthly: limit(x.salaryMonthly, 0, 1000000, 0),
    expensesMonthly: limit(x.expensesMonthly, 0, 1000000, 0),
    savingsMonthly: limit(x.savingsMonthly, 0, 1000000, 0),
    salaryGrowthPct: limit(x.salaryGrowthPct, -20, 40, 2),
    expenseGrowthPct: limit(x.expenseGrowthPct, -20, 40, 2),
    savingsGrowthPct: limit(x.savingsGrowthPct, -20, 40, 0),
    stocksSharePct: limit(x.stocksSharePct, 0, 100, 60),
    cryptoSharePct: limit(x.cryptoSharePct, 0, 100, 10),
    cashSharePct: limit(x.cashSharePct, 0, 100, 30),
    stocksReturnPct: limit(x.stocksReturnPct, -50, 50, 5),
    cryptoReturnPct: limit(x.cryptoReturnPct, -80, 100, 0),
    cashReturnPct: limit(x.cashReturnPct, -20, 20, 1.5),
    inflationPct: limit(x.inflationPct, -5, 25, 2),
    horizonYears: Math.round(limit(x.horizonYears, 1, 35, 15)),
    goalAmount: limit(x.goalAmount, 0, 1000000000, 0),
  }
}
export function normalizedShares(s: ForecastSettings) {
  const sum = s.stocksSharePct + s.cryptoSharePct + s.cashSharePct
  return sum > 0
    ? { stocks: s.stocksSharePct / sum, crypto: s.cryptoSharePct / sum, cash: s.cashSharePct / sum }
    : { stocks: 0, crypto: 0, cash: 1 }
}
function monthlyRate(annualPct: number) {
  return Math.pow(1 + Math.max(-95, annualPct) / 100, 1 / 12) - 1
}
function scenarioReturns(s: ForecastSettings, scenario: ScenarioKey) {
  const offset = scenario === 'prudent' ? -1 : scenario === 'dynamic' ? 1 : 0
  return {
    stocks: monthlyRate(s.stocksReturnPct + offset * 3),
    crypto: monthlyRate(s.cryptoReturnPct + offset * 10),
    cash: monthlyRate(s.cashReturnPct + offset * 0.6),
  }
}
export function milestoneLevels(s: ForecastSettings): number[] {
  return [...new Set([...STANDARD_MILESTONES, ...(s.goalAmount > 0 ? [s.goalAmount] : [])])].sort((a,b) => a-b)
}

export function projectForecast(
  initial: ForecastStart,
  raw: ForecastSettings,
  scenario: ScenarioKey = 'central',
  asOf: Date = new Date(),
): ForecastResult {
  const s = cleanForecastSettings(raw)
  const rates = scenarioReturns(s, scenario)
  const shares = normalizedShares(s)
  let stocks = Math.max(0, initial.stocks)
  let crypto = Math.max(0, initial.crypto)
  let cash = Math.max(0, initial.cash)
  // Other assets and existing debts are held constant in this simplified model.
  const otherNet = initial.netWorth - stocks - crypto - cash
  let contributed = 0
  const levels = milestoneLevels(s)
  const crossings: Record<number, number | null> = {}
  for (const n of levels) crossings[n] = initial.netWorth >= n ? 0 : null
  const points: ForecastPoint[] = []
  const totalMonths = s.horizonYears * 12
  const origin = new Date(asOf.getFullYear(), asOf.getMonth(), 1)
  for (let month = 0; month <= totalMonths; month++) {
    const yearFraction = month / 12
    const income = s.salaryMonthly * Math.pow(1 + s.salaryGrowthPct / 100, yearFraction)
    const expenses = s.expensesMonthly * Math.pow(1 + s.expenseGrowthPct / 100, yearFraction)
    const desiredContribution = s.savingsMonthly * Math.pow(1 + s.savingsGrowthPct / 100, yearFraction)
    const budget = s.salaryMonthly > 0 ? Math.max(0, income - expenses) : desiredContribution
    const contribution = month === 0 ? 0 : Math.min(desiredContribution, budget)
    if (month > 0) {
      stocks = stocks * (1 + rates.stocks) + contribution * shares.stocks
      crypto = crypto * (1 + rates.crypto) + contribution * shares.crypto
      cash = cash * (1 + rates.cash) + contribution * shares.cash
      contributed += contribution
    }
    const nominal = stocks + crypto + cash + otherNet
    const inflation = Math.pow(1 + s.inflationPct / 100, month / 12)
    const date = new Date(origin.getFullYear(), origin.getMonth() + month, 1)
    const point: ForecastPoint = {
      month,
      year: date.getFullYear(),
      label: date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
      stocks, crypto, cash, otherNet,
      nominal,
      real: nominal / inflation,
      contributed,
      income,
      expenses,
      monthlyContribution: contribution,
    }
    points.push(point)
    for (const level of levels) if (crossings[level] === null && nominal >= level) crossings[level] = month
  }
  const last = points[points.length - 1]
  return {
    points,
    yearly: points.filter((p, i) => i % 12 === 0),
    crossings,
    final: last,
    totalContributed: contributed,
    nominalGrowth: last.nominal - initial.netWorth - contributed,
  }
}
export function monthToLabel(month: number | null, asOf: Date = new Date()): string {
  if (month === null) return 'Hors horizon'
  if (month === 0) return 'Déjà atteint'
  const d = new Date(asOf.getFullYear(), asOf.getMonth() + month, 1)
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
}
export function suggestMonthlyContribution(initial: ForecastStart, s: ForecastSettings, target: number): number | null {
  if (target <= initial.netWorth) return 0
  let low = 0
  let high = 20000
  const rates = scenarioReturns(s, 'central')
  const shares = normalizedShares(s)
  const otherNet = initial.netWorth - Math.max(0, initial.stocks) - Math.max(0, initial.crypto) - Math.max(0, initial.cash)
  // Run a numerical end-value calculation without allocating hundreds of
  // monthly chart labels per trial. This stays responsive on mobile sliders.
  const end = (amount: number) => {
    let stocks = Math.max(0, initial.stocks)
    let crypto = Math.max(0, initial.crypto)
    let cash = Math.max(0, initial.cash)
    for (let month = 1; month <= s.horizonYears * 12; month++) {
      const years = month / 12
      const income = s.salaryMonthly * Math.pow(1 + s.salaryGrowthPct / 100, years)
      const expenses = s.expensesMonthly * Math.pow(1 + s.expenseGrowthPct / 100, years)
      const desired = amount * Math.pow(1 + s.savingsGrowthPct / 100, years)
      const contribution = Math.min(desired, s.salaryMonthly > 0 ? Math.max(0, income - expenses) : desired)
      stocks = stocks * (1 + rates.stocks) + contribution * shares.stocks
      crypto = crypto * (1 + rates.crypto) + contribution * shares.crypto
      cash = cash * (1 + rates.cash) + contribution * shares.cash
    }
    return stocks + crypto + cash + otherNet
  }
  if (end(high) < target) return null
  for (let i=0; i<27; i++) {
    const mid = (low + high) / 2
    if (end(mid) >= target) high = mid
    else low = mid
  }
  return Math.ceil(high)
}

/**
 * Return every month or every full 12-month interval from the same
 * simulation. Both views share identical savings, return and debt
 * assumptions; switching scale never changes the financial result.
 */
export function forecastTimeline(
  result: ForecastResult,
  unit: 'monthly' | 'yearly',
  periods: number,
): ForecastPoint[] {
  const step = unit === 'monthly' ? 1 : 12
  const maxPeriods = Math.min(Math.max(0, Math.floor(periods)), Math.floor((result.points.length - 1) / step))
  return Array.from({ length: maxPeriods + 1 }, (_, index) => result.points[index * step])
}


/**
 * Values used to render the future allocation of simulated financial holdings.
 * Nonfinancial assets and net liabilities (point.otherNet) are intentionally
 * excluded from pie slices: a donut chart cannot represent negative values,
 * and including them would distort the percentage denominator.
 */
export type ForecastAllocationKey = 'stocks' | 'crypto' | 'cash'
export interface ForecastAllocationSlice {
  key: ForecastAllocationKey
  value: number
  percent: number
}
export function forecastAllocation(
  point: Pick<ForecastPoint, 'stocks' | 'crypto' | 'cash'>,
  purchasingPowerFactor = 1,
): { total: number; slices: ForecastAllocationSlice[] } {
  const factor = Number.isFinite(purchasingPowerFactor) && purchasingPowerFactor > 0
    ? purchasingPowerFactor : 1
  const amounts: { key: ForecastAllocationKey; amount: number }[] = [
    { key: 'stocks', amount: point.stocks },
    { key: 'crypto', amount: point.crypto },
    { key: 'cash', amount: point.cash },
  ]
  const slices = amounts.map(({ key, amount }) => ({
    key,
    value: Number.isFinite(amount) ? Math.max(0, amount) / factor : 0,
    percent: 0,
  }))
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  return {
    total,
    slices: slices.map(slice => ({
      ...slice,
      percent: total > 0 ? slice.value / total * 100 : 0,
    })),
  }
}
