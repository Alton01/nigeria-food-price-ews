import { ImageResponse } from "next/og"

import { BRAND_GREEN, WheatTile } from "@/lib/brand"

export const alt = "NaijaFoodWatch: Nigeria food price early warning, with forecasts and WFP price alerts"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const LEVELS = [
  { name: "Normal", bg: "#d1fae5", fg: "#065f46" },
  { name: "Stress", bg: "#fef3c7", fg: "#92400e" },
  { name: "Alert", bg: "#ffedd5", fg: "#9a3412" },
  { name: "Crisis", bg: "#fee2e2", fg: "#991b1b" },
]

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #ffffff 0%, #ecfdf5 100%)",
          color: "#0f172a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <WheatTile size={96} radius={22} />
          <div style={{ fontSize: 52, fontWeight: 700 }}>NaijaFoodWatch</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>Nigeria food price early warning</div>
          <div style={{ fontSize: 30, color: "#475569", lineHeight: 1.4, maxWidth: 860 }}>
            Staple food prices in 13 states, 1- and 2-month forecasts, and WFP price alerts.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 14 }}>
            {LEVELS.map((l) => (
              <div
                key={l.name}
                style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: l.bg, color: l.fg, fontSize: 26, fontWeight: 600 }}
              >
                {l.name}
              </div>
            ))}
          </div>
          <div
            style={{ display: "flex", padding: "12px 26px", borderRadius: 999, background: "#1d4ed8", color: "white", fontSize: 26, fontWeight: 600 }}
          >
            Built by Alton
          </div>
        </div>

        <div style={{ position: "absolute", left: 0, top: 0, width: 16, height: "100%", background: BRAND_GREEN }} />
      </div>
    ),
    size,
  )
}