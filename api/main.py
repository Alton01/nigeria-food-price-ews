"""FastAPI backend"""

import math
import os

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

import engine
from schemas import MapEntry, ScenarioRequest, ScenarioResponse, SeriesResponse, StateSummary

app = FastAPI(
    title="Nigeria Food Price Early-Warning API",
    version="1.0.0",
    description="Monthly retail food price history, 1- and 2-month forecasts and WFP-style price alerts for 13 Nigerian states.",
)

allowed = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=allowed, allow_methods=["GET", "POST"], allow_headers=["Content-Type"])

#FOOD_ORDER lists the 7 forecast foods first, then the 3 history-only foods,
FOOD_ORDER = engine.META["forecast_foods"] + engine.META["history_only_foods"]

#add_months adds months to a "YYYY-MM" label.
def add_months(month, n):
    year, mon = map(int, month.split("-"))
    total = year * 12 + (mon - 1) + n
    return f"{total // 12}-{total % 12 + 1:02d}"


#fetches one state and food, or stops with a clear 404 "No price data…"
def require_series(state, food):
    series = engine.get_series(state, food)
    if series is None:
        raise HTTPException(status_code=404, detail=f"No price data for {food} in {state}.")
    return series


@app.get("/")
def health():
    return {"status": "ok", "service": "Nigeria Food Price Early-Warning API"}


@app.get("/api/model-info")
def model_info():
    meta = engine.META
    return {
        "latest_month": meta["latest_month"],
        "horizons": meta["horizons"],
        "forecast_foods": meta["forecast_foods"],
        "history_only_foods": meta["history_only_foods"],
        "alert_thresholds": meta["alert_thresholds"],
        "range_80_pct": {k: [round(math.expm1(q) * 100, 1) for q in v] for k, v in meta["range_quantiles"].items()},
        "test_metrics": meta["test_metrics"],
        "exchange_rate_latest": meta["exchange_rate_latest"],
        "states": len(engine.APP_DATA["states"]),
        "data_source": "WFP Food Prices for Nigeria (Humanitarian Data Exchange)",
    }

##response_model makes FastAPI check each reply against schemas.py, so the website always receives the shape it expects.
@app.get("/api/states", response_model=list[StateSummary])
def states():
    result = []
    for state in sorted(engine.APP_DATA["states"]):
        info = engine.APP_DATA["states"][state]
        foods = []
        for food in FOOD_ORDER:
            series = engine.get_series(state, food)
            if not series or not series["history"]:
                continue
            last = series["history"][-1]
            foods.append({
                "food": food, "unit": series["unit"], "forecastable": series["forecastable"],
                "latest_price": last["price"], "latest_month": last["month"],
                "alert_now": series.get("alert_now"),
            })
        result.append({"state": state, **info, "foods": foods})
    return result


#returns everything the results page needs: history, forecasts, ranges, alerts, drivers and units.
@app.get("/api/series", response_model=SeriesResponse)
def series(state: str = Query(..., max_length=40), food: str = Query(..., max_length=40)):
    data = require_series(state, food)
    return {
        "state": state, "food": food,
        "state_status": engine.APP_DATA["states"][state]["status"],
        "unit": data["unit"], "local_unit_kg": data.get("local_unit_kg"),
        "forecastable": data["forecastable"], "last_real_month": data["last_real_month"],
        "alert_now": data.get("alert_now"), "history": data["history"], "forecasts": data["forecasts"],
    }

#returns one entry per state for the chosen food (whether it has data, its latest price and its alert) to colour the map.
@app.get("/api/map", response_model=list[MapEntry])
def price_map(food: str = Query(..., max_length=40)):
    if food not in FOOD_ORDER:
        raise HTTPException(status_code=404, detail=f"Unknown food: {food}.")
    entries = []
    for state in sorted(engine.APP_DATA["states"]):
        data = engine.get_series(state, food)
        entry = {"state": state, "state_status": engine.APP_DATA["states"][state]["status"], "has_food": bool(data)}
        if data and data["history"]:
            entry.update(forecastable=data["forecastable"], latest_price=data["history"][-1]["price"],
                         alert_now=data.get("alert_now"))
        entries.append(entry)
    return entries

#runs the "what if" engine.
#response_model makes FastAPI check each reply against schemas.py, so the website always receives the shape it expects.
@app.post("/api/scenario", response_model=ScenarioResponse)
def scenario(req: ScenarioRequest):
    require_series(req.state, req.food)
    try:
        result = engine.scenario_forecast(req.state, req.food, req.exchange_rate_change_pct, req.petrol_change_pct)
    except KeyError:
        raise HTTPException(status_code=422, detail=f"{req.food} in {req.state} has no forecast (history only).")
    for f in result["forecasts"]:
        f["month"] = add_months(engine.META["latest_month"], f["horizon"])
    return {"state": req.state, "food": req.food, "exchange_rate_change_pct": req.exchange_rate_change_pct,
            "petrol_change_pct": req.petrol_change_pct, **result}