# NWD — suivi de patrimoine

Next.js · Supabase · Recharts · Framer Motion

## Montants historiques et positions détaillées

Les relevés historiques existants restent la **référence de patrimoine**. Il n'y a **aucune migration automatique** de montants vers des positions fictives. Les actifs historiques apparaissent dans chaque catégorie en tant que « Montant à répartir ».

1. Ouvrir **Portefeuilles** et toucher « Répartir » depuis Bourse, Crypto ou Épargne.
2. Ajouter un nom et, si la catégorie le permet, un ticker et une quantité (par exemple BTC, SOL, NVDA, GOOG ou GOOGL).
3. Dans « Montant déjà comptabilisé », indiquer la part issue du relevé historique, par exemple 500 € provenant des 4 200 € de crypto historiques. À 0 €, la position est traitée comme un apport supplémentaire.
4. Le total est calculé ainsi : **base du dernier relevé manuel - sommes allouées + valeur actuelle de toutes les positions**. Les dettes sont ensuite déduites.

Exemple : patrimoine historique 19 310 €, allocation crypto de 2 000 €, valeur actuelle de la position crypto 2 500 € → patrimoine actuel 19 810 € (à dettes égales).

## Cours de marché

- **Crypto :** CoinGecko /simple/price (BTC, SOL, ETH, XRP, ADA, DOGE, AVAX, LINK, DOT, LTC, UNI, BNB). Option : variable serveur `COINGECKO_DEMO_API_KEY` pour relever les limites du plan gratuit.
- **Actions et ETF :** source Yahoo Finance Chart publique mais **non officielle**, sujette à limitations et pannes. Le symbol doit être celui de l'actif coté (ex. NVDA, GOOG, AAPL, VWCE.DE). Les informations peuvent être différées ou refusées.
- **Conversion USD/EUR :** Frankfurter v2 (taux de référence différés).
- La route serveur `/api/market-quotes` effectue les requêtes, limite à 25 symboles par appel et garde les réponses en cache.
- Les cotations reviennent généralement dans les 15 minutes en usage normal, ou par « Actualiser ». L'interface affiche la date du cours. Si une source échoue, elle conserve le dernier cours connu ou le montant saisi/initial, **sans inventer de prix**.
- Aucune connexion au compte-titres ou exchange ; c'est un suivi déclaratif, pas un service de courtage.

## Snapshots Supabase

À l'ouverture de l'application par un utilisateur authentifié, une sauvegarde **automatique au maximum une fois par jour** enregistre le total du patrimoine et sa répartition si les prix nécessaires sont disponibles et récents. Un relevé manuel du jour est toujours prioritaire. Les snapshots automatiques sont distingués des relevés manuels (`is_automatic`) et ne deviennent jamais la nouvelle base historique des allocations ; cela empêche de compter plusieurs fois les hausses/baisse de marché.

**Important :** le suivi quotidien fonctionne **à la visite**. L'application ne déclenche pas de tâche programmée lorsque personne ne l'ouvre.

## Installation

```bash
npm ci
npm run dev
npm run test:portfolio
npx tsc --noEmit
npm run lint
npm run build
```

Variables côté Vercel : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` et, facultativement, `COINGECKO_DEMO_API_KEY`. Ne pas committer de clés secrètes.

Migration déjà appliquée à Supabase : colonnes de marché et d'allocation dans `assets`, drapeau `is_automatic` dans `net_worth_snapshots`. Les anciens relevés n'ont pas été modifiés.

## Projection studio and app icon

- **Analyses → Projections** (`/analyses?tab=projections`): enter net salary, monthly spending, planned savings, time horizon, target, returns, inflation and allocation of future savings.
- The profile is saved per authenticated user in Supabase (`finance_forecast_profiles`, RLS enabled), and can also be accessed from Settings and the dashboard.
- Compares prudent / central / dynamic deterministic scenarios. Milestone dates and personalized budget feedback are illustrative, not investment recommendations. No tax, sale of other assets, or debt amortization is modeled.
- Generated NWD brand icon lives in `public/nwd-icon.png`, `public/apple-touch-icon.png` and `app/icon.png`.
- Forecast model tests: `npm run test:forecast`.
