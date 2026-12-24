"""Shapes of the data the API accepts and returns. FastAPI checks every request against these."""
from typing import Literal, Optional

from pydantic import BaseModel, Field

#BaseModel defines a data shape. FastAPI checks that every incoming request and outgoing response fits it, 
# and turns it into JSON automatically.
#Literal[...] limits a field to exact words.

AlertLevel = Literal["Normal", "Stress", "Alert", "Crisis"]
PriceStatus = Literal["observed", "interpolated", "estimated"]
StateStatus = Literal["live", "estimated"]

#Alert is one alert: its level and its score in standard deviations.
class Alert(BaseModel):
    level: Optional[AlertLevel] = None
    score: Optional[float] = None


class HistoryPoint(BaseModel):
    month: str
    price: float
    status: PriceStatus
    low: Optional[float] = None
    high: Optional[float] = None


class Forecast(BaseModel):
    horizon: int
    month: str
    price: float
    low: float
    high: float
    change_pct: float
    alert: Alert
    drivers: dict[str, float]


class FoodSummary(BaseModel):
    food: str
    unit: str
    forecastable: bool
    latest_price: float
    latest_month: str
    alert_now: Optional[Alert] = None


class StateSummary(BaseModel):
    state: str
    status: StateStatus
    last_real_month: str
    markets: int
    foods: list[FoodSummary]

#SeriesResponse is everything the results page needs for one state and food:
class SeriesResponse(BaseModel):
    state: str
    food: str
    state_status: StateStatus
    unit: str
    local_unit_kg: Optional[float] = None
    forecastable: bool
    last_real_month: str
    alert_now: Optional[Alert] = None
    history: list[HistoryPoint]
    forecasts: list[Forecast]

#for state
class MapEntry(BaseModel):
    state: str
    state_status: StateStatus
    has_food: bool
    forecastable: bool = False
    latest_price: Optional[float] = None
    alert_now: Optional[Alert] = None

#ScenarioRequest is what the "what if" panel sends.
class ScenarioRequest(BaseModel):
    state: str = Field(min_length=1, max_length=40)
    food: str = Field(min_length=1, max_length=40)
    exchange_rate_change_pct: float = Field(0, ge=-30, le=50,
        description="Change in naira per US dollar this month. +10 means the naira is 10% weaker.")
    petrol_change_pct: float = Field(0, ge=-50, le=100,
        description="Change in the petrol price this month, in %.")

#ScenarioResponse returns the scenario's forecasts,
class ScenarioResponse(BaseModel):
    state: str
    food: str
    price_now: float
    exchange_rate_change_pct: float
    petrol_change_pct: float
    forecasts: list[Forecast]