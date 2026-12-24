#loads the models and data once, and reruns the models for "what if" scenarios.

"""Loads the trained models and app data once, and reruns forecasts for "what if" scenarios."""
import json
import math
from pathlib import Path

import pandas as pd
import xgboost as xgb

MODEL_DIR = Path(__file__).parent / "models"

with open(MODEL_DIR / "app_data.json", encoding="utf-8") as f:
    APP_DATA = json.load(f)

META = APP_DATA["meta"]
FEATURES = META["features"]
CATEGORIES = META["categories"]
HORIZONS = META["horizons"]
BLEND = META["blend_weight_model"]
RANGES = {int(key[1:]): value for key, value in META["range_quantiles"].items()}
THRESHOLDS = META["alert_thresholds"]
DRIVER_GROUPS = META["driver_groups"]
CATEGORY_COLUMNS = ("food", "admin1")

#loads the 1- and 2-month XGBoost models once, so each request is fast.
MODELS = {}
for h in HORIZONS:
    booster = xgb.Booster()
    booster.load_model(str(MODEL_DIR / f"food_price_h{h}.json"))
    MODELS[h] = booster

FX_FEATURES = ["fx_ret_1", "fx_ret_3", "fx_ret_12"]
PETROL_FEATURES = ["petrol_ret_3"]

#alert_level converts a score into Normal, Stress, Alert or Crisis using WFP's thresholds (0.25, 1 and 2)
def alert_level(score):
    """Turns an ALPS score into WFP's alert level."""
    if score is None:
        return None
    if score < THRESHOLDS["Stress"]:
        return "Normal"
    if score < THRESHOLDS["Alert"]:
        return "Stress"
    return "Alert" if score < THRESHOLDS["Crisis"] else "Crisis"

#returns the stored history, forecasts and alerts for one state and food, or None if that pair doesn't exist.
def get_series(state, food):
    """Returns the stored history, forecasts and alerts for one state and food, or None."""
    return APP_DATA["series"].get(state, {}).get(food)

#builds the one-row table the model expects, with columns in the exact training order. 
#Food and state become pd.Categorical with the same category lists as training, which is essential for correct predictions.
#astype(float) turns any missing value (None) into a blank the model can handle.

def build_frame(features):
    """Builds the one-row table the model expects, with food and state as categories."""
    frame = pd.DataFrame({name: [features[name]] for name in FEATURES})
    for col in CATEGORY_COLUMNS:
        frame[col] = pd.Categorical(frame[col], categories=CATEGORIES[col])
    numeric = [name for name in FEATURES if name not in CATEGORY_COLUMNS]
    frame[numeric] = frame[numeric].astype(float)
    return frame[FEATURES]

#adds a change to a feature, leaving it blank if it was blank.
def shifted(value, shift):
    return None if value is None else value + shift

#is the "what if" engine. It copies the latest inputs, then adds the shock: log1p(x / 100) turns "+10% naira per dollar"
#(a weaker naira) or "+20% petrol" into the same log-change units as the exchange-rate and petrol features.
#pred_contribs=True gives the SHAP values behind the scenario, grouped into the 8 drivers in percentage points,
#like the stored forecasts.
def scenario_forecast(state, food, exchange_rate_change_pct=0.0, petrol_change_pct=0.0):
    """Reruns both models for one state and food after an exchange-rate or petrol shock this month."""
    inputs = APP_DATA["latest_inputs"].get(f"{state}|{food}")
    if inputs is None:
        raise KeyError(f"No forecast inputs for {food} in {state}")

    features = dict(inputs["features"])
    fx_shift = math.log1p(exchange_rate_change_pct / 100)
    petrol_shift = math.log1p(petrol_change_pct / 100)
    for name in FX_FEATURES:
        features[name] = shifted(features[name], fx_shift)
    for name in PETROL_FEATURES:
        features[name] = shifted(features[name], petrol_shift)

    matrix = xgb.DMatrix(build_frame(features), enable_categorical=True)
    price_now = math.exp(inputs["log_price"])
    start_low = inputs["start_low"] or price_now
    start_high = inputs["start_high"] or price_now
    alert_sd = inputs.get("alert_sd")
    alert_now = inputs.get("alert_now_score")

    results = []
    for h in HORIZONS:
        change = BLEND * float(MODELS[h].predict(matrix)[0])
        contribs = MODELS[h].predict(matrix, pred_contribs=True)[0][:-1] * BLEND
        by_feature = dict(zip(FEATURES, contribs))
        low_q, high_q = RANGES[h]
        score = alert_now + change / alert_sd if alert_sd and alert_now is not None else None
        results.append({
            "horizon": h,
            "price": round(price_now * math.exp(change), 1),
            "low": round(start_low * math.exp(change + low_q), 1),
            "high": round(start_high * math.exp(change + high_q), 1),
            "change_pct": round(math.expm1(change) * 100, 2),
            "alert": {"level": alert_level(score), "score": None if score is None else round(score, 2)},
            "drivers": {group: round(float(sum(by_feature[f] for f in cols)) * 100, 3)
                        for group, cols in DRIVER_GROUPS.items()},
        })
    return {"price_now": round(price_now, 1), "forecasts": results}