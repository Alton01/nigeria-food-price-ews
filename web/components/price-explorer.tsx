"use client"

import { useEffect, useMemo, useState } from "react"
import { Info } from "lucide-react"

import {
  getMap, getModelInfo, getSeries, getStates,
  type MapEntry, type SeriesResponse, type StateSummary,
} from "@/lib/api"
import { formatMonth } from "@/lib/format"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { DriversPanel, ForecastCards } from "@/components/forecast-panel"
import { PriceChart } from "@/components/price-chart"
import { StateMap } from "@/components/state-map"
import { WhatIf } from "@/components/what-if"

const DEFAULT_STATE = "Borno"
const DEFAULT_FOOD = "Millet"

type Loaded<T> = { key: string; data: T | null; error: string | null }

function message(err: unknown) {
  return err instanceof TypeError
    ? "Could not reach the NaijaFoodWatch server. Please check your connection and try again."
    : err instanceof Error ? err.message : "Something went wrong."
}

export function PriceExplorer() {
  const [states, setStates] = useState<StateSummary[] | null>(null)
  const [statesError, setStatesError] = useState<string | null>(null)
  const [exchangeRate, setExchangeRate] = useState<number | null>(null)
  const [state, setState] = useState(DEFAULT_STATE)
  const [food, setFood] = useState(DEFAULT_FOOD)
  const [series, setSeries] = useState<Loaded<SeriesResponse> | null>(null)
  const [mapData, setMapData] = useState<Loaded<MapEntry[]> | null>(null)

  // 1) Load the list of states and foods, and today's exchange rate, once
  useEffect(() => {
    getStates().then(setStates).catch((err) => setStatesError(message(err)))
    getModelInfo().then((info) => setExchangeRate(info.exchange_rate_latest)).catch(() => undefined)
  }, [])

  const stateInfo = states?.find((s) => s.state === state)
  const foods = useMemo(() => stateInfo?.foods ?? [], [stateInfo])
  const foodInfo = foods.find((f) => f.food === food)
  const seriesKey = `${state}|${food}`

  // 2) Load the selected state's price history and forecasts
  useEffect(() => {
    if (!foodInfo) return
    const controller = new AbortController()
    getSeries(state, food, controller.signal)
      .then((data) => setSeries({ key: seriesKey, data, error: null }))
      .catch((err) => { if (!controller.signal.aborted) setSeries({ key: seriesKey, data: null, error: message(err) }) })
    return () => controller.abort()
  }, [state, food, foodInfo, seriesKey])

  // 3) Load the map for the selected food
  useEffect(() => {
    const controller = new AbortController()
    getMap(food, controller.signal)
      .then((data) => setMapData({ key: food, data, error: null }))
      .catch((err) => { if (!controller.signal.aborted) setMapData({ key: food, data: null, error: message(err) }) })
    return () => controller.abort()
  }, [food])

  function chooseState(next: string) {
    setState(next)
    const nextFoods = states?.find((s) => s.state === next)?.foods ?? []
    if (!nextFoods.some((f) => f.food === food) && nextFoods.length) setFood(nextFoods[0].food)
  }

  if (statesError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Prices could not be loaded</AlertTitle>
        <AlertDescription>{statesError}</AlertDescription>
      </Alert>
    )
  }

  const current = series?.key === seriesKey ? series : null
  const data = current?.data ?? null
  const stateItems = (states ?? []).map((s) => ({ value: s.state, label: s.status === "estimated" ? `${s.state} (estimated)` : s.state }))
  const foodItems = foods.map((f) => ({ value: f.food, label: f.forecastable ? f.food : `${f.food} (history only)` }))

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
        <div className="space-y-2">
          <label htmlFor="state-select" className="text-sm font-medium">State</label>
          <Select items={stateItems} value={state} onValueChange={(v) => v && chooseState(v)} disabled={!states}>
            <SelectTrigger id="state-select" className="w-full"><SelectValue placeholder="Loading states…" /></SelectTrigger>
            <SelectContent>
              {stateItems.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label htmlFor="food-select" className="text-sm font-medium">Food</label>
          <Select items={foodItems} value={food} onValueChange={(v) => v && setFood(v)} disabled={!states}>
            <SelectTrigger id="food-select" className="w-full"><SelectValue placeholder="Loading foods…" /></SelectTrigger>
            <SelectContent>
              {foodItems.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Notices about estimated states and history-only foods */}
      {stateInfo?.status === "estimated" && (
        <Alert>
          <Info />
          <AlertTitle>Estimated prices for {state}</AlertTitle>
          <AlertDescription>
            WFP stopped recording prices here after {formatMonth(stateInfo.last_real_month)}. Prices since then are
            estimated from north-east market trends, so the likely ranges are wide.
          </AlertDescription>
        </Alert>
      )}
      {foodInfo && !foodInfo.forecastable && (
        <Alert>
          <Info />
          <AlertTitle>History only</AlertTitle>
          <AlertDescription>
            No state has recorded {food} prices since {formatMonth(foodInfo.latest_month)}, so there is no forecast.
            The chart shows its past prices.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: prices, forecasts, chart, drivers, what-if */}
        <div className="space-y-6 lg:col-span-2">
          {current?.error && (
            <Alert variant="destructive">
              <AlertTitle>Could not load {food} in {state}</AlertTitle>
              <AlertDescription>{current.error}</AlertDescription>
            </Alert>
          )}
          {!data && !current?.error && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                {[0, 1, 2].map((i) => <Skeleton key={i} className="h-36 rounded-xl" />)}
              </div>
              <Skeleton className="h-80 rounded-xl" />
            </div>
          )}
          {data && (
            <>
              <ForecastCards data={data} forecasts={data.forecasts} />
              <Card>
                <CardHeader>
                  <CardTitle>{food} prices in {state}</CardTitle>
                  <CardDescription>
                    Monthly retail price {data.unit === "L" ? "per litre" : "per kg"}, from WFP market monitoring
                    {data.forecasts.length > 0 ? ", with the next two months forecast." : "."}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <PriceChart history={data.history} forecasts={data.forecasts} />
                </CardContent>
              </Card>
              <DriversPanel forecasts={data.forecasts} />
              {data.forecasts.length > 0 && exchangeRate && (
                <WhatIf key={seriesKey} state={state} food={food} baseline={data.forecasts} exchangeRateNow={exchangeRate} />
              )}
            </>
          )}
        </div>

        {/* Right: map */}
        <div className="lg:col-span-1">
          <Card className="lg:sticky lg:top-24">
            <CardHeader>
              <CardTitle>{food} alerts across Nigeria</CardTitle>
              <CardDescription>Current price alert in each state WFP monitors.</CardDescription>
            </CardHeader>
            <CardContent>
              {mapData?.key === food && mapData.error ? (
                <p className="text-sm text-destructive">{mapData.error}</p>
              ) : (
                <StateMap
                  entries={mapData?.key === food ? mapData.data : null}
                  food={food}
                  unit={foodInfo?.unit ?? "kg"}
                  selected={state}
                  onSelect={chooseState}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}