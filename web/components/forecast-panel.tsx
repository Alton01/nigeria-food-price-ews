"use client"

import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react"

import type { Alert, Forecast, SeriesResponse } from "@/lib/api"
import { ALERT_STYLES, formatMonth, formatNaira, formatPct, perUnit } from "@/lib/format"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function AlertBadge({ alert, className }: { alert: Alert | null | undefined; className?: string }) {
  if (!alert?.level) {
    return <span className={cn("rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground", className)}>No alert</span>
  }
  const style = ALERT_STYLES[alert.level]
  return (
    <span
      title={style.hint}
      className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", style.badge, className)}
    >
      {alert.level}
    </span>
  )
}

function localMeasure(food: string, kg: number | null) {
  if (!kg) return null
  return food === "Yam" ? `per ${kg} kg` : `per mudu (${kg} kg)`
}

function ChangeIcon({ pct }: { pct: number }) {
  if (pct > 0.5) return <ArrowUp className="size-4 text-orange-600 dark:text-orange-400" aria-hidden />
  if (pct < -0.5) return <ArrowDown className="size-4 text-emerald-600 dark:text-emerald-400" aria-hidden />
  return <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
}

export function ForecastCards({ data, forecasts }: { data: SeriesResponse; forecasts: Forecast[] }) {
  const now = data.history[data.history.length - 1]
  const measure = localMeasure(data.food, data.local_unit_kg)
  const estimated = now.status === "estimated"

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card size="sm">
        <CardHeader>
          <CardDescription>Now · {formatMonth(now.month)}</CardDescription>
          <CardTitle className="text-3xl tabular-nums">{formatNaira(now.price)}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="text-muted-foreground">
            {perUnit(data.unit)}
            {measure && data.local_unit_kg && (
              <> · about {formatNaira(now.price * data.local_unit_kg)} {measure}</>
            )}
          </p>
          {estimated && now.low != null && now.high != null && (
            <p className="text-xs text-muted-foreground">
              Estimated, likely {formatNaira(now.low)} – {formatNaira(now.high)}
            </p>
          )}
          <AlertBadge alert={data.alert_now} />
        </CardContent>
      </Card>

      {forecasts.map((f) => (
        <Card key={f.horizon} size="sm">
          <CardHeader>
            <CardDescription>
              {formatMonth(f.month)} · {f.horizon} month{f.horizon > 1 ? "s" : ""} ahead
            </CardDescription>
            <CardTitle className="flex items-center gap-2 text-3xl tabular-nums">
              {formatNaira(f.price)}
              <ChangeIcon pct={f.change_pct} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">{formatPct(f.change_pct)}</span> vs now
            </p>
            <p className="text-xs text-muted-foreground">
              Likely range {formatNaira(f.low)} – {formatNaira(f.high)}
            </p>
            <AlertBadge alert={f.alert} />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function DriverBars({ drivers }: { drivers: Record<string, number> }) {
  const items = Object.entries(drivers)
    .filter(([, value]) => Math.abs(value) >= 0.01)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  const max = Math.max(...items.map(([, value]) => Math.abs(value)), 0.0001)

  if (!items.length) {
    return <p className="text-sm text-muted-foreground">No single factor moved this forecast noticeably.</p>
  }
  return (
    <ul className="space-y-3">
      {items.map(([name, value]) => {
        const up = value > 0
        return (
          <li key={name} className="space-y-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span>{name}</span>
              <span className={cn("font-medium tabular-nums", up ? "text-orange-700 dark:text-orange-400" : "text-emerald-700 dark:text-emerald-400")}>
                {up ? "+" : "\u2212"}{Math.abs(value).toFixed(2)} pts
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-muted" aria-hidden>
              <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
              <div
                className={cn("absolute inset-y-0 rounded-full", up ? "left-1/2 bg-orange-500" : "right-1/2 bg-emerald-500")}
                style={{ width: `${(Math.abs(value) / max) * 50}%` }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function DriversPanel({ forecasts }: { forecasts: Forecast[] }) {
  if (!forecasts.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>What is driving the forecast</CardTitle>
        <CardDescription>
          How much each factor pushed the forecast up (orange) or down (green), in percentage points of price change.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue={forecasts[0].horizon}>
          <TabsList>
            {forecasts.map((f) => (
              <TabsTrigger key={f.horizon} value={f.horizon} className="px-3">
                {f.horizon} month{f.horizon > 1 ? "s" : ""}
              </TabsTrigger>
            ))}
          </TabsList>
          {forecasts.map((f) => (
            <TabsContent key={f.horizon} value={f.horizon} className="pt-4">
              <DriverBars drivers={f.drivers} />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  )
}