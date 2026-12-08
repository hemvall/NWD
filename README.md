# NWD — Personal finance

NWD is a mobile-first personal finance tracker built with Next.js, Recharts, Framer Motion and Supabase. It tracks **assets, liabilities, net worth and historical snapshots**.

## Main screens

- **Home** (`/`): net worth, grouped market/savings totals, historical sparklines and a net-worth chart.
- **Portfolios** (`/assets`): one record per holding (ETF, stock, crypto, savings account, etc.), with name, category, euro valuation and optional details. Filter, search, expand, edit or remove a holding.
- **Analysis** (`/analyses`): net-worth history, historical comparisons, monthly savings, portfolio allocation and projections.
- **Debts** (`/liabilities`): liabilities and editing.
- **Settings** (`/settings`): goals, export and account management.

## Important data behavior

Values are **entered manually**; NWD does not claim to fetch live broker or crypto prices. Sparklines for portfolio categories show actual saved net-worth snapshots only when historical category detail exists. No synthetic price history is generated.

The existing Supabase `assets`, `liabilities` and `net_worth_snapshots` tables are reused without a schema migration. To describe a holding, create a separate asset record for each instrument and use its optional notes field for the ticker, quantity, broker or account name. When there are no live asset rows, historical category totals may be shown as the last recorded snapshot.

## Run locally

```bash
npm ci
npm run dev
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in your local environment. Never commit secrets.

## Quality checks

```bash
npx tsc --noEmit
npm run lint
npm run build
```
