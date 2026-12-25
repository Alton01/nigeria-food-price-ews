import type { Metadata } from "next"
import Link from "next/link"

import { ALERT_LEVELS, ALERT_STYLES } from "@/lib/format"
import { cn } from "@/lib/utils"
import { BuiltBy } from "@/components/built-by"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "About the model",
  description:
    "How NaijaFoodWatch forecasts Nigerian food prices: WFP market data, an XGBoost model, honest test results, WFP price alerts and known limits.",
}

const SCORE_RANGES: Record<string, string> = {
  Normal: "below 0.25",
  Stress: "0.25 to 1",
  Alert: "1 to 2",
  Crisis: "2 or more",
}

const RESULTS = [
  { label: "1 month ahead", model: "4.4%", naive: "4.9%", note: "Model wins; direction right 61.8% of the time" },
  { label: "2 months ahead", model: "8.5%", naive: "8.5%", note: "A tie with “no change”" },
]

const TOOLS = [
  ["Data and training", "Python, pandas, NumPy, XGBoost, Optuna, SHAP values, Google Colab"],
  ["API", "FastAPI, Pydantic, Uvicorn, deployed on Vercel"],
  ["Website", "Next.js, TypeScript, Tailwind CSS, shadcn/ui, Recharts, deployed on Vercel"],
]

type SectionProps = {
  title: string
  description?: string
  className?: string
  children: React.ReactNode
}

function Section({ title, description, className, children }: SectionProps) {
  return (
    <Card className={cn("w-full", className)}>
      <CardHeader>
        <CardTitle className="text-xl">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed">{children}</CardContent>
    </Card>
  )
}

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8">
      <section className="w-full space-y-3 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">About the model</h1>
        <p className="text-lg font-medium sm:text-xl">
          Prices come from WFP market monitoring. Forecasts are estimates, not guarantees, and prices in states marked
          &quot;estimated&quot; are modelled from north-east market trends.
        </p>
        <p className="text-sm sm:text-base">
          NaijaFoodWatch shows what staple foods cost across 13 Nigerian states, forecasts prices one and two months
          ahead, and flags when prices are unusually high for the time of year. This page explains where the numbers
          come from, how well the forecasts work, and where they fall short.
        </p>
        <div className="flex justify-center">
          <BuiltBy />
        </div>
      </section>

      <Section title="The data" description="World Food Programme (WFP) market price monitoring, via the Humanitarian Data Exchange.">
        <p>
          The app uses WFP&apos;s Food Prices for Nigeria dataset (about 91,000 price records). It keeps retail prices from
          2015 onwards for 13 states and 10 staple foods, and converts every price to naira per kg (per litre for palm oil).
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Live states:</strong> Borno and Yobe, where WFP still records prices every month.</li>
          <li><strong>Adamawa:</strong> real prices up to November 2025, estimated since then.</li>
          <li><strong>The other 10 states:</strong> real prices up to January 2023, estimated since then.</li>
        </ul>
        <p>
          Estimated prices follow the north-east trend: the last real price in a state is moved in line with the median
          price in Borno and Yobe markets. In tests on real data this was usually within about ±48% for the 10 states
          and ±28% for Adamawa, so the app shows these prices with wide ranges and an &ldquo;Estimated&rdquo; label.
        </p>
      </Section>

      <Section title="Cleaning the prices">
        <ul className="list-disc space-y-1 pl-5">
          <li>Prices recorded in other units were converted to a per-kg price.</li>
          <li>Prices more than 2.5 times above or below the recent median for that market were removed as likely recording errors.</li>
          <li>129 yam prices from Mubi and Biu before 2024 were removed after checks showed they were recording errors.</li>
          <li>Each state&apos;s monthly price is the median across its markets, so one unusual market cannot pull it far.</li>
        </ul>
      </Section>

      <Section title="How the forecast works" description="One gradient-boosted tree model (XGBoost) for each forecast horizon.">
        <p>
          For each state and food, the model looks at 19 signals: recent price changes over 1 to 12 months, how far the
          price is from its yearly average, how much it has been jumping around, the gap between markets, the north-east
          trend, recent exchange-rate moves, the month of the year, and which food and state it is.
        </p>
        <p>
          It was tuned with Optuna and trained so that recent years count more (a two-year half-life), because
          Nigeria&apos;s prices behaved very differently after the 2023 naira devaluation. The final forecast is an even
          50/50 blend of the model and &ldquo;no change&rdquo;, which proved more reliable than the model alone.
        </p>
        <p>
          Forecasts are given for <strong>7 foods</strong>: millet, sorghum, cowpeas, yam, palm oil, and local and
          imported rice. Maize, gari and shelled groundnuts are <strong>history only</strong>, because no state has
          recorded their prices recently enough to forecast honestly.
        </p>
        <p>
          The <strong>Drivers</strong> panel uses SHAP values to show how much each group of signals (momentum,
          exchange rate and others) pushed the forecast up or down.
        </p>
      </Section>

      <Section
        title="How well does it work?"
        description="Walk-forward test: the model was retrained month by month and only ever saw data from before the month it forecast."
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-medium">Forecast</th>
                <th className="py-2 pr-3 font-medium">Model error</th>
                <th className="py-2 pr-3 font-medium">&ldquo;No change&rdquo; error</th>
                <th className="py-2 font-medium">Result</th>
              </tr>
            </thead>
            <tbody>
              {RESULTS.map((r) => (
                <tr key={r.label} className="border-b last:border-0">
                  <td className="py-2 pr-3 font-medium">{r.label}</td>
                  <td className="py-2 pr-3 tabular-nums">{r.model}</td>
                  <td className="py-2 pr-3 tabular-nums">{r.naive}</td>
                  <td className="py-2">{r.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted-foreground">
          Errors are the median percentage gap between the forecast and the real price, on months the model had not seen. &ldquo;No change&rdquo;
          means guessing next month&apos;s price will equal this month&apos;s, a hard baseline to beat for food prices.
        </p>
        <p>
          Three-month forecasts were tested and dropped because they did no better than &ldquo;no change&rdquo;. The
          shaded band on the chart is an 80% likely range from the test errors: roughly −12% to +14% one month ahead and
          −18% to +25% two months ahead, wider for estimated states.
        </p>
      </Section>

      <Section title="Price alerts" description="WFP's Alert for Price Spikes (ALPS) method.">
        <p>
          Each month&apos;s price is compared with its usual level for that time of year over the past three years (at
          least 18 months of data are needed). The gap, measured in typical monthly swings, gives an ALPS score:
        </p>
        <ul className="space-y-2">
          {ALERT_LEVELS.map((level) => (
            <li key={level} className="flex flex-wrap items-center gap-2">
              <span className={cn("inline-flex w-20 justify-center rounded-md border px-2 py-0.5 text-xs font-medium", ALERT_STYLES[level].badge)}>
                {level}
              </span>
              <span className="text-muted-foreground">Score {SCORE_RANGES[level]}.</span>
              <span>{ALERT_STYLES[level].hint}</span>
            </li>
          ))}
        </ul>
        <p>Forecast alerts take today&apos;s score and add the forecast price move, so a predicted rise can raise the level.</p>
      </Section>

      <Section title="The “what if” slider">
        <p>
          The slider changes the recent exchange-rate move and reruns the model. The effect is deliberately
          modest: a 10% weaker naira adds well under 1% to next month&apos;s forecast, because food prices respond to the
          exchange rate gradually and the forecast is blended with &ldquo;no change&rdquo;.
        </p>
        <p>
          <strong>Why there is no petrol slider:</strong> the model does use petrol prices, but WFP only records them in
          Borno and Yobe, and 2024 is missing entirely, a year of big petrol price rises after the fuel subsidy ended in 2023.
          With so little data the petrol effect came out unreliable (sometimes a petrol rise even lowered the forecast),
          so it is left out of the website rather than shown misleadingly.
        </p>
      </Section>

      <Section title="Limitations">
        <ul className="list-disc space-y-1 pl-5">
          <li>Only Borno and Yobe have current prices. Prices for other states are estimates and should be read as a rough guide.</li>
          <li>The model learns from past prices. It cannot foresee sudden shocks such as conflict, flooding, border closures or policy changes.</li>
          <li>Two-month forecasts are no more accurate than assuming prices stay the same. Treat them as a direction, not a precise number.</li>
          <li>Local measures (mudu and so on) vary by market. The conversions are approximate.</li>
          <li>This is a portfolio project, not an official WFP or government product. Do not rely on it alone for buying, aid or policy decisions.</li>
        </ul>
      </Section>

      <Section title="Privacy">
        <p>
          There are no accounts, no cookies for tracking and no personal data. The only things sent to the server are the
          state, food and slider value you choose, and nothing is stored. Your light or dark theme choice is kept only in
          your own browser.
        </p>
      </Section>

      <Section title="Tools">
        <dl className="space-y-2">
          {TOOLS.map(([name, list]) => (
            <div key={name} className="grid gap-1 sm:grid-cols-[10rem_1fr]">
              <dt className="font-medium">{name}</dt>
              <dd className="text-muted-foreground">{list}</dd>
            </div>
          ))}
        </dl>
        <p>
          Data: World Food Programme, Food Prices for Nigeria, via the Humanitarian Data Exchange (
          <a className="underline underline-offset-4" href="https://data.humdata.org/dataset/wfp-food-prices-for-nigeria" target="_blank" rel="noreferrer">
            https://data.humdata.org/dataset/wfp-food-prices-for-nigeria
          </a>
          ).
        </p>
      </Section>

      <p className="text-center text-sm">
        <Link href="/" className="font-medium underline underline-offset-4">
          ← Back to prices
        </Link>
      </p>
    </div>
  )
}