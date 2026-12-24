import { BuiltBy } from "@/components/built-by"
import { PriceExplorer } from "@/components/price-explorer"

export default function Home() {
  return (
    <div className="space-y-8 flex flex-col w-full max-w-7xl items-center justify-center">
      <section className="space-y-3 flex flex-col w-full max-w-7xl items-center justify-center text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl py-3">Nigeria food price early warning</h1>
        
         <p className="max-w-7xl text-lg sm:text-xl font-semibold ">
                  Prices come from WFP market monitoring. Forecasts are estimates, not guarantees, and prices in
                  states marked &quot;estimated&quot; are modelled from north-east market trends.
                </p>

         <p className="max-w-7xl text-sm sm:text-base">
          Retail prices of staple foods in 13 Nigerian states, with 1- and 2-month forecasts and alerts when prices
          are unusually high for the time of year. Choose a state and a food, or tap a state on the map.
        </p>       
        <BuiltBy />
      </section>
      <PriceExplorer />
    </div>
  )
}