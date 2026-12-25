# NaijaFoodWatch: Nigeria Food Price Early Warning

**Live app:** https://naijafoodwatch.vercel.app
**API:** https://naijafoodwatch-api.vercel.app (interactive docs: https://naijafoodwatch-api.vercel.app/docs)
**Built by:** Alton Obinna Okwuonu (https://altonobinna.com)

NaijaFoodWatch shows what staple foods cost across 13 Nigerian states, forecasts prices one and two months ahead, and flags when prices are unusually high for the time of year using the World Food Programme's Alert for Price Spikes (ALPS) method.

---

## Features

- **Prices by state and food:** price per kg (or litre) and per local measure (e.g. mudu), from WFP market monitoring.
- **1- and 2-month forecasts** with an 80% likely range and % change.
- **WFP price alerts:** Normal, Stress, Alert or Crisis, for today and for each forecast month.
- **Drivers:** SHAP values show which signals (momentum, exchange rate, others) pushed each forecast up or down.
- **Price chart:** real, estimated and forecast prices with the likely-range band (last 3 years or all history).
- **Tile map of Nigeria:** current alert level for the chosen food in every monitored state; tap a state to select it.
- **"What if" slider:** see how the forecast responds if the naira weakens or strengthens this month.
- Light and dark mode, mobile-friendly, no accounts and no personal data.

## Data

- **Source:** WFP Food Prices for Nigeria, via the Humanitarian Data Exchange: https://data.humdata.org/dataset/wfp-food-prices-for-nigeria
- **Scope:** retail prices, 2015 to November 2026, 13 states, 10 staple foods (about 91,000 raw records).
- **Live states:** Borno and Yobe (monthly prices to November 2026).
- **Estimated states:** Adamawa (real prices to November 2025) and 10 other states (real prices to January 2023). Later months are estimated from the north-east market trend and shown with wide ranges.
- **Forecast foods (7):** millet, sorghum, cowpeas, yam, palm oil, rice (local), rice (imported).
- **History only (3):** maize, gari, groundnuts (shelled), because no state has recorded them recently enough to forecast.

## Model

| Item | Detail |
|---|---|
| Algorithm | XGBoost (`reg:absoluteerror`), one model per horizon (1 and 2 months) |
| Inputs | 19 features: price momentum (1–12 months), volatility, gap from yearly average, market spread, north-east trend, exchange-rate moves, petrol, month, food, state |
| Tuning | Optuna; recent data weighted more (2-year half-life) |
| Final forecast | 50/50 blend of the model and "no change" |
| Likely range | 80% split-conformal range from test errors |
| Alerts | WFP ALPS on a 36-month window (minimum 18 points) |

### Test results (walk-forward, median % error)

| Horizon | Model | "No change" | Result |
|---|---|---|---|
| 1 month | **4.4%** | 4.9% | Model wins; direction right 61.8% of the time |
| 2 months | 8.5% | 8.5% | Tie |

Three-month forecasts were tested and dropped because they did not beat "no change". Full details are in the [model card](MODEL_CARD.md) and on the app's About page: https://naijafoodwatch.vercel.app/about

## Tech stack

- **Data and training:** Python, pandas, NumPy, XGBoost, Optuna, SHAP, Google Colab
- **API:** FastAPI, Pydantic, Uvicorn, deployed on Vercel (Python serverless)
- **Website:** Next.js 16 (App Router), TypeScript, Tailwind CSS, shadcn/ui, Recharts, next-themes, deployed on Vercel

## Project structure

```
nigeria-food-price-ews/
├── notebooks/
│   └── 01_food_price_training.ipynb   # data cleaning, features, training, testing, export
├── api/                               # FastAPI backend
│   ├── main.py                        # routes and CORS
│   ├── engine.py                      # loads models, builds features, forecasts, alerts, drivers
│   ├── schemas.py                     # request and response models
│   ├── requirements.txt
│   └── models/
│       ├── app_data.json              # history, forecasts, alerts and metadata
│       ├── food_price_h1.json         # XGBoost model, 1 month ahead
│       └── food_price_h2.json         # XGBoost model, 2 months ahead
└── web/                               # Next.js frontend
    ├── app/                           # pages, layout, icons, link preview image
    ├── components/                    # explorer, chart, forecast cards, map, what-if slider
    └── lib/                           # API client and formatting helpers
```

## API endpoints

| Method | Endpoint | What it returns |
|---|---|---|
| GET | `/` | Health check |
| GET | `/api/model-info` | Test results, ranges, latest month, exchange rate |
| GET | `/api/states` | States with their status and available foods |
| GET | `/api/series?state=Borno&food=Millet` | Price history, forecasts and alerts for one state and food |
| GET | `/api/map?food=Millet` | Current alert level for every state for one food |
| POST | `/api/scenario` | Forecasts with an exchange-rate change, e.g. `{"state": "Borno", "food": "Millet", "exchange_rate_change_pct": 10}` |

State and food names are case-sensitive (`Borno`, not `borno`).

## Run locally

Needs Python 3.12 and Node.js 20 or later.

```bash
git clone https://github.com/YOUR-USERNAME/nigeria-food-price-ews.git
cd nigeria-food-price-ews
```

**API** (terminal 1):

```bash
cd api
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at http://127.0.0.1:8000 (docs at http://127.0.0.1:8000/docs). On macOS, XGBoost needs OpenMP: `brew install libomp`.

**Website** (terminal 2):

```bash
cd web
npm install
npm run dev
```

The site runs at http://localhost:3000 and uses http://127.0.0.1:8000 by default.

## Deployment

Two Vercel projects from this one repo:

| Project | Root directory | Environment variable |
|---|---|---|
| API | `api` | `ALLOWED_ORIGINS=https://naijafoodwatch.vercel.app,http://localhost:3000` |
| Website | `web` | `NEXT_PUBLIC_API_URL=https://naijafoodwatch-api.vercel.app` |

Every push to `main` redeploys both.

## Limitations

- Only Borno and Yobe have current prices; other states are estimates and should be read as a rough guide.
- The model learns from past prices and cannot foresee shocks such as conflict, flooding, border closures or policy changes.
- Two-month forecasts are no more accurate than "no change"; treat them as a direction.
- Petrol prices are recorded only in Borno and Yobe, with 2024 missing, so the petrol scenario is kept out of the website.
- This is a portfolio project, not an official WFP or government product.

## Licence

See [LICENSE](LICENSE). Price data © World Food Programme, used under the terms on the Humanitarian Data Exchange.