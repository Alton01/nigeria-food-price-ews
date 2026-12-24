"use client"

import { useEffect, useState } from "react"
import { Loader2, RotateCcw } from "lucide-react"

import { runScenario, type Forecast } from "@/lib/api"
import { formatMonth, formatNaira, formatPct } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"

type WhatIfProps = {
  state: string
  food: string
  baseline: Forecast[]
  exchangeRateNow: number
}

export function WhatIf({ state, food, baseline, exchangeRateNow }: WhatIfProps) {
  const [change, setChange] = useState(0)
  const [scenario, setScenario] = useState<Forecast[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Ask the API again a moment after the slider stops moving
  useEffect(() => {
    if (change === 0) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setLoading(true)
      try {
        const result = await runScenario(state, food, change, controller.signal)
        setScenario(result.forecasts)
        setError(null)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Could not update the forecast.")
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 350)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [change, state, food])

  const shown = change !== 0 && scenario ? scenario : baseline
  const busy = change !== 0 && loading
  const rateAfter = exchangeRateNow * (1 + change / 100)
  const direction = change > 0 ? "weaker" : change < 0 ? "stronger" : "unchanged"

  return (
    <Card>
      <CardHeader>
        <CardTitle>What if the naira moved this month?</CardTitle>
        <CardDescription>
          Drag the slider to see how the forecast responds if the exchange rate changes now. The model reacts
          gradually, as food prices usually do.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <p id="fx-label" className="font-medium">Naira per US dollar</p>
            <p className="tabular-nums">
              {formatNaira(exchangeRateNow)} → <span className="font-semibold">{formatNaira(rateAfter)}</span>{" "}
              <span className="text-muted-foreground">
                ({change === 0 ? "no change" : `${formatPct(change, 0)}, naira ${direction}`})
              </span>
            </p>
          </div>
          <Slider
            aria-labelledby="fx-label"
            min={-30}
            max={50}
            step={5}
            value={[change]}
            onValueChange={(value) => setChange(typeof value === "number" ? value : value[0])}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Naira 30% stronger</span>
            <span>Naira 50% weaker</span>
          </div>
        </div>

        <div className={cn("grid gap-3 sm:grid-cols-2 transition-opacity", busy && "opacity-60")} aria-live="polite">
          {shown.map((f) => {
            const base = baseline.find((b) => b.horizon === f.horizon)
            const diff = base ? ((f.price - base.price) / base.price) * 100 : 0
            return (
              <div key={f.horizon} className="rounded-lg border p-4">
                <p className="text-xs text-muted-foreground">
                  {formatMonth(f.month)} · {f.horizon} month{f.horizon > 1 ? "s" : ""} ahead
                </p>
                <p className="mt-1 flex items-center gap-2 text-2xl font-semibold tabular-nums">
                  {formatNaira(f.price)}
                  {busy && <Loader2 className="size-4 animate-spin text-muted-foreground" aria-hidden />}
                </p>
                <p className="text-sm text-muted-foreground">
                  {change === 0 || Math.abs(diff) < 0.05 ? (
                    "Same as the main forecast"
                  ) : (
                    <span className={diff > 0 ? "text-orange-700 dark:text-orange-400" : "text-emerald-700 dark:text-emerald-400"}>
                      {formatPct(diff)} vs the main forecast ({formatNaira(base?.price)})
                    </span>
                  )}
                </p>
              </div>
            )
          })}
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {change !== 0 && (
          <Button variant="ghost" size="sm" onClick={() => setChange(0)}>
            <RotateCcw aria-hidden />
            Reset
          </Button>
        )}
      </CardContent>
    </Card>
  )
}