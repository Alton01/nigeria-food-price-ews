// Shared formatting helpers and alert colours for NaijaFoodWatch.
import type { AlertLevel, PriceStatus } from "@/lib/api"

export const ALERT_LEVELS: AlertLevel[] = ["Normal", "Stress", "Alert", "Crisis"]

// Colours for each alert level, in light and dark mode
export const ALERT_STYLES: Record<AlertLevel, { badge: string; tile: string; text: string; hint: string }> = {
  Normal: {
    badge: "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950",
    tile: "bg-emerald-500 text-white dark:bg-emerald-600",
    text: "text-emerald-700 dark:text-emerald-400",
    hint: "Price is at or below its usual level for this time of year.",
  },
  Stress: {
    badge: "bg-amber-400 text-amber-950 dark:bg-amber-400 dark:text-amber-950",
    tile: "bg-amber-400 text-amber-950 dark:bg-amber-500",
    text: "text-amber-700 dark:text-amber-400",
    hint: "Price is somewhat above its usual level. Worth watching.",
  },
  Alert: {
    badge: "bg-orange-600 text-white dark:bg-orange-500 dark:text-orange-950",
    tile: "bg-orange-600 text-white dark:bg-orange-500 dark:text-orange-950",
    text: "text-orange-700 dark:text-orange-400",
    hint: "Price is well above its usual level. Households may struggle.",
  },
  Crisis: {
    badge: "bg-red-700 text-white dark:bg-red-500 dark:text-red-950",
    tile: "bg-red-700 text-white dark:bg-red-500 dark:text-red-950",
    text: "text-red-700 dark:text-red-400",
    hint: "Price is extremely high for the time of year. Urgent attention needed.",
  },
}

export const STATUS_LABELS: Record<PriceStatus, string> = {
  observed: "Real price",
  interpolated: "Filled (1–2 month gap)",
  estimated: "Estimated",
}

const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })

// 1234.5 -> "₦1,235"
export function formatNaira(value: number | null | undefined): string {
  return value == null ? "—" : naira.format(value)
}

// "2026-11" -> "Nov 2026"
export function formatMonth(month: string): string {
  const [year, mon] = month.split("-").map(Number)
  return new Date(Date.UTC(year, mon - 1, 1)).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" })
}

// "kg" -> "per kg", "L" -> "per litre"
export function perUnit(unit: string): string {
  return unit === "L" ? "per litre" : "per kg"
}

// +1.234 -> "+1.2%"
export function formatPct(value: number, digits = 1): string {
  const sign = value > 0 ? "+" : value < 0 ? "\u2212" : ""
  return `${sign}${Math.abs(value).toFixed(digits)}%`
}