# NWD — suivi de patrimoine

Next.js · Supabase · Recharts · Framer Motion

## Mise à jour des soldes et relevés mensuels

Dans **Portefeuilles**, ouvre une position puis choisis **Modifier le solde** :
- **Nouveau solde** remplace le montant actuel (par exemple 3 800 €).
- **Ajouter / retirer** applique une variation signée au solde (par exemple +1 800 €). Le solde final est affiché avant confirmation.
- Pour un ancien **Solde historique**, utilise **Modifier** directement. Il est remplacé par une position manuelle sans ajouter une seconde fois sa valeur. Si ce montant est déjà inclus dans un autre compte, indique zéro ; ne le fais que s'il s'agit effectivement du même argent.
- **Ajouter** crée un nouveau placement ; les anciens soldes ne sont jamais absorbés implicitement.

**Enregistrer le mois**, depuis Portefeuilles ou Analyses, copie les valeurs actuelles dans l'historique ; aucune position n'est modifiée. Les relevés générés depuis le portefeuille sont marqués `is_automatic: true` et le détail JSON contient `_record_kind: "monthly"`. Cela évite de changer la base historique et de recompter des positions déjà valorisées. Réenregistrer le même mois actualise ce relevé. Le dernier relevé historique manuel reste protégé car il contient le solde initial non encore remplacé.

Les données historiques ne sont pas modifiées automatiquement : corriger un doublon ancien requiert de confirmer le solde réel de chaque compte.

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

## Running app

The running journal is now maintained in Pace. The Supabase `sport_running_sessions` migration and table remain intact for existing users. No training records are deleted by this change.
