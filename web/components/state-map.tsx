"use client"

import type { MapEntry } from "@/lib/api"
import { ALERT_LEVELS, ALERT_STYLES, formatNaira } from "@/lib/format"
import { cn } from "@/lib/utils"

// Each state's square on a 7 x 7 grid, placed roughly where it sits in Nigeria: [code, column, row]
const TILES: Record<string, [string, number, number]> = {
  Sokoto: ["SO", 1, 1], Zamfara: ["ZA", 2, 1], Katsina: ["KT", 3, 1], Kano: ["KN", 4, 1],
  Jigawa: ["JI", 5, 1], Yobe: ["YO", 6, 1], Borno: ["BO", 7, 1],
  Kebbi: ["KE", 1, 2], Niger: ["NI", 2, 2], Kaduna: ["KD", 3, 2], Bauchi: ["BA", 4, 2],
  Gombe: ["GO", 6, 2], Adamawa: ["AD", 7, 2],
  Kwara: ["KW", 1, 3], FCT: ["FC", 3, 3], Nasarawa: ["NA", 4, 3], Plateau: ["PL", 5, 3], Taraba: ["TA", 6, 3],
  Oyo: ["OY", 1, 4], Osun: ["OS", 2, 4], Ekiti: ["EK", 3, 4], Kogi: ["KO", 4, 4], Benue: ["BE", 5, 4],
  Ogun: ["OG", 1, 5], Ondo: ["ON", 2, 5], Edo: ["ED", 3, 5], Enugu: ["EN", 4, 5], Ebonyi: ["EB", 5, 5],
  "Cross River": ["CR", 6, 5],
  Lagos: ["LA", 1, 6], Delta: ["DE", 2, 6], Anambra: ["AN", 3, 6], Imo: ["IM", 4, 6], Abia: ["AB", 5, 6],
  "Akwa Ibom": ["AK", 6, 6],
  Bayelsa: ["BY", 2, 7], Rivers: ["RI", 3, 7],
}

type StateMapProps = {
  entries: MapEntry[] | null
  food: string
  unit: string
  selected: string
  onSelect: (state: string) => void
}

export function StateMap({ entries, food, unit, selected, onSelect }: StateMapProps) {
  const byState = new Map((entries ?? []).map((e) => [e.state, e]))

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" role="group" aria-label={`Map of Nigeria coloured by ${food} price alert`}>
        {Object.entries(TILES).map(([state, [code, col, row]]) => {
          const entry = byState.get(state)
          const hasData = !!entry?.has_food
          const level = entry?.alert_now?.level
          const isSelected = state === selected
          const label = !entry
            ? `${state}: no WFP price data`
            : !hasData
              ? `${state}: no ${food} prices`
              : `${state}: ${formatNaira(entry.latest_price)} ${unit === "L" ? "per litre" : "per kg"}, ${level ?? "no"} alert, ${entry.state_status} data`

          const tileClass = cn(
            "flex aspect-square flex-col items-center justify-center rounded-md text-[10px] font-semibold leading-tight sm:text-xs",
            hasData && level ? ALERT_STYLES[level].tile : "bg-muted text-muted-foreground/70",
            entry && entry.state_status === "estimated" && hasData && "border-2 border-dashed border-foreground/40",
            isSelected && "ring-2 ring-foreground ring-offset-2 ring-offset-background"
          )
          const style = { gridColumnStart: col, gridRowStart: row }

          return entry && hasData ? (
            <button key={state} type="button" title={label} aria-label={label} aria-pressed={isSelected}
              onClick={() => onSelect(state)} className={cn(tileClass, "transition-transform hover:scale-105")} style={style}>
              {code}
            </button>
          ) : (
            <div key={state} title={label} aria-label={label} className={tileClass} style={style}>
              {code}
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {ALERT_LEVELS.map((level) => (
          <span key={level} className="inline-flex items-center gap-1.5">
            <span className={cn("size-3 rounded-sm", ALERT_STYLES[level].tile)} />
            {level}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm bg-muted" /> No data
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded-sm border-2 border-dashed border-foreground/40" /> Estimated prices
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Tiles are placed roughly where each state sits. Tap a coloured tile to see that state.
      </p>
    </div>
  )
}