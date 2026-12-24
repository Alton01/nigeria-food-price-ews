import { BuiltBy } from "@/components/built-by"
import { PriceExplorer } from "@/components/price-explorer"

export default function Home() {
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Nigeria food price early warning</h1>
        <p className="max-w-3xl text-muted-foreground">
          Retail prices of staple foods in 13 Nigerian states, with 1- and 2-month forecasts and alerts when prices
          are unusually high for the time of year. Choose a state and a food, or tap a state on the map.
        </p>
        <BuiltBy />
      </section>
      <PriceExplorer />
    </div>
  )
}