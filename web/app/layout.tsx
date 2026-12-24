import type { Metadata, Viewport } from "next"
import Link from "next/link"
import { Geist, Geist_Mono } from "next/font/google"
import { Wheat } from "lucide-react"

import "./globals.css"
import { BuiltBy } from "@/components/built-by"
import { ModeToggle } from "@/components/mode-toggle"
import { ThemeProvider } from "@/components/theme-provider"

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] })

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")

const description =
  "Monthly retail prices of staple foods in 13 Nigerian states, with 1- and 2-month forecasts and WFP-style price-spike alerts. Built on WFP market data with an explainable XGBoost model."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "NaijaFoodWatch: Nigeria Food Price Early Warning", template: "%s | NaijaFoodWatch" },
  description,
  applicationName: "NaijaFoodWatch",
  keywords: ["Nigeria food prices", "food price forecast", "early warning", "WFP", "food security", "XGBoost", "machine learning"],
  authors: [{ name: "Alton Obinna Okwuonu", url: "https://altonobinna.com" }],
  creator: "Alton Obinna Okwuonu",
  category: "economics",
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "NaijaFoodWatch", title: "NaijaFoodWatch: Nigeria Food Price Early Warning", description, locale: "en_US" },
  twitter: { card: "summary_large_image", title: "NaijaFoodWatch: Nigeria Food Price Early Warning", description },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
  colorScheme: "light dark",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
              <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
                <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950">
                    <Wheat className="size-5" aria-hidden />
                  </span>
                  NaijaFoodWatch
                </Link>
                <nav className="flex items-center gap-1 text-sm sm:gap-3">
                  <Link href="/" className="rounded-md px-2 py-1.5 text-muted-foreground hover:text-foreground">
                    Prices
                  </Link>
                  <Link href="/about" className="rounded-md px-2 py-1.5 text-muted-foreground hover:text-foreground">
                    <span className="sm:hidden">About</span>
                    <span className="hidden sm:inline">About the App</span>
                  </Link>
                  <ModeToggle />
                </nav>
              </div>
            </header>

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">{children}</main>

            <footer className="border-t">
              <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                 <BuiltBy variant="inline" className="shrink-0" />
                <p>
                  Prices come from WFP market monitoring. Forecasts are estimates, not guarantees, and prices in
                  states marked &quot;estimated&quot; are modelled from north-east market trends.
                </p>
              
              </div>
            </footer>
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}