// Types and helpers for talking to the NaijaFoodWatch FastAPI backend.

export type AlertLevel = "Normal" | "Stress" | "Alert" | "Crisis"
export type PriceStatus = "observed" | "interpolated" | "estimated"
export type StateStatus = "live" | "estimated"

export interface Alert {
  level: AlertLevel | null
  score: number | null
}

export interface HistoryPoint {
  month: string // "YYYY-MM"
  price: number
  status: PriceStatus
  low: number | null
  high: number | null
}

export interface Forecast {
  horizon: number
  month: string
  price: number
  low: number
  high: number
  change_pct: number
  alert: Alert
  drivers: Record<string, number>
}

export interface FoodSummary {
  food: string
  unit: string
  forecastable: boolean
  latest_price: number
  latest_month: string
  alert_now: Alert | null
}

export interface StateSummary {
  state: string
  status: StateStatus
  last_real_month: string
  markets: number
  foods: FoodSummary[]
}

export interface SeriesResponse {
  state: string
  food: string
  state_status: StateStatus
  unit: string
  local_unit_kg: number | null
  forecastable: boolean
  last_real_month: string
  alert_now: Alert | null
  history: HistoryPoint[]
  forecasts: Forecast[]
}

export interface MapEntry {
  state: string
  state_status: StateStatus
  has_food: boolean
  forecastable: boolean
  latest_price: number | null
  alert_now: Alert | null
}

export interface ScenarioResponse {
  state: string
  food: string
  price_now: number
  exchange_rate_change_pct: number
  petrol_change_pct: number
  forecasts: Forecast[]
}

export interface ModelInfo {
  latest_month: string
  horizons: number[]
  forecast_foods: string[]
  history_only_foods: string[]
  alert_thresholds: Record<string, number>
  range_80_pct: Record<string, [number, number]>
  test_metrics: Record<string, Record<string, { median_pct_error: number; direction_right_pct: number } | number>>
  exchange_rate_latest: number
  states: number
  data_source: string
}

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "")

// Turns a FastAPI error response into a readable sentence
async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json()
    if (Array.isArray(body?.detail)) {
      return body.detail.map((d: { msg?: string }) => d.msg).filter(Boolean).join("; ")
    }
    if (typeof body?.detail === "string") return body.detail
  } catch {
    // The response was not JSON; fall through to the generic message
  }
  return `Request failed (status ${res.status})`
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, init)
  if (!res.ok) throw new Error(await readError(res))
  return (await res.json()) as T
}

export function getStates(signal?: AbortSignal) {
  return request<StateSummary[]>("/api/states", { signal })
}

export function getSeries(state: string, food: string, signal?: AbortSignal) {
  const query = new URLSearchParams({ state, food })
  return request<SeriesResponse>(`/api/series?${query}`, { signal })
}

export function getMap(food: string, signal?: AbortSignal) {
  return request<MapEntry[]>(`/api/map?${new URLSearchParams({ food })}`, { signal })
}

// Reruns the forecast if the naira moves by the given % this month (+10 = 10% weaker)
export function runScenario(state: string, food: string, exchangeRateChangePct: number, signal?: AbortSignal) {
  return request<ScenarioResponse>("/api/scenario", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ state, food, exchange_rate_change_pct: exchangeRateChangePct }),
    signal,
  })
}

// Model facts for the About page (re-checked at most once an hour)
export function getModelInfo() {
  return request<ModelInfo>("/api/model-info", { next: { revalidate: 3600 } })
}