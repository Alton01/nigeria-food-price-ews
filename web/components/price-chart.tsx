"use client"

import { useMemo, useState } from "react"
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import type { Forecast, HistoryPoint } from "@/lib/api"
import { formatMonth, formatNaira } from "@/lib/format"
import { Button } from "@/components/ui/button"

type Row = {
  month: string
  real?: number
  estimated?: number
  forecast?: number
  band?: [number, number]
}

const COLORS = { real: "#059669", estimated: "#d97706", forecast: "#2563eb", band: "#3b82f6" }

function buildRows(history: HistoryPoint[], forecasts: Forecast[]): Row[] {
  const rows: Row[] = history.map((p) => {
    const row: Row = { month: p.month }
    if (p.status === "estimated") {
      row.estimated = p.price
      if (p.low != null && p.high != null) row.band = [p.low, p.high]
    } else {
      row.real = p.price
    }
    return row
  })
  // Join the solid and dashed lines where estimates begin
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].estimated != null && rows[i - 1].real != null && rows[i - 1].estimated == null) {
      rows[i - 1].estimated = rows[i - 1].real
    }
  }
  // Start the forecast line (and its range) from the latest month
  const last = rows[rows.length - 1]
  if (last && forecasts.length) {
    const value = last.real ?? last.estimated
    if (value != null) {
      last.forecast = value
      last.band = last.band ?? [value, value]
    }
  }
  forecasts.forEach((f) => rows.push({ month: f.month, forecast: f.price, band: [f.low, f.high] }))
  return rows
}

function ChartTooltip({ active, payload, label }: {
  active?: boolean
  payload?: { dataKey?: string | number; value?: number | number[] }[]
  label?: string
}) {
  if (!active || !payload?.length || !label) return null
  const get = (key: string) => payload.find((p) => p.dataKey === key)?.value
  const real = get("real") as number | undefined
  const estimated = get("estimated") as number | undefined
  const forecast = get("forecast") as number | undefined
  const band = get("band") as number[] | undefined
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="mb-1 font-semibold">{formatMonth(label)}</p>
      {real != null && <p>Real price: <span className="font-medium">{formatNaira(real)}</span></p>}
      {real == null && estimated != null && <p>Estimated: <span className="font-medium">{formatNaira(estimated)}</span></p>}
      {real == null && estimated == null && forecast != null && (
        <p>Forecast: <span className="font-medium">{formatNaira(forecast)}</span></p>
      )}
      {band && band[0] !== band[1] && (
        <p className="text-muted-foreground">Likely range: {formatNaira(band[0])} – {formatNaira(band[1])}</p>
      )}
    </div>
  )
}

function LegendItem({ color, label, dashed = false, area = false }: { color: string; label: string; dashed?: boolean; area?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {area ? (
        <span className="h-3 w-4 rounded-sm" style={{ backgroundColor: color, opacity: 0.25 }} />
      ) : (
        <span className="w-5 border-t-2" style={{ borderColor: color, borderTopStyle: dashed ? "dashed" : "solid" }} />
      )}
      {label}
    </span>
  )
}

export function PriceChart({ history, forecasts }: { history: HistoryPoint[]; forecasts: Forecast[] }) {
  const [range, setRange] = useState<"3y" | "all">("3y")
  const allRows = useMemo(() => buildRows(history, forecasts), [history, forecasts])
  const rows = range === "all" ? allRows : allRows.slice(-(36 + forecasts.length))
  const hasEstimates = history.some((p) => p.status === "estimated")

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <LegendItem color={COLORS.real} label="Real price" />
          {hasEstimates && <LegendItem color={COLORS.estimated} label="Estimated" dashed />}
          {forecasts.length > 0 && <LegendItem color={COLORS.forecast} label="Forecast" dashed />}
          <LegendItem color={COLORS.band} label="Likely range (80%)" area />
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant={range === "3y" ? "secondary" : "ghost"} onClick={() => setRange("3y")}>
            3 years
          </Button>
          <Button size="sm" variant={range === "all" ? "secondary" : "ghost"} onClick={() => setRange("all")}>
            All
          </Button>
        </div>
      </div>

      <div className="h-72 w-full sm:h-80" role="img" aria-label="Price history and forecast chart">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid stroke="#94a3b8" strokeOpacity={0.25} vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonth}
              tick={{ fill: "#64748b", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              minTickGap={32}
            />
            <YAxis
              tickFormatter={(v: number) => formatNaira(v)}
              tick={{ fill: "#64748b", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={72}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area dataKey="band" stroke="none" fill={COLORS.band} fillOpacity={0.18} isAnimationActive={false} connectNulls />
            <Line dataKey="real" stroke={COLORS.real} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="estimated" stroke={COLORS.estimated} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            <Line dataKey="forecast" stroke={COLORS.forecast} strokeWidth={2.5} strokeDasharray="3 3"
              dot={{ r: 3, fill: COLORS.forecast }} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}