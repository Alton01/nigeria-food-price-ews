import { ArrowUpRight } from "lucide-react"

import { cn } from "@/lib/utils"

const PORTFOLIO_URL = "https://altonobinna.com"

type BuiltByProps = {
  variant?: "pill" | "inline"
  className?: string
}

export function BuiltBy({ variant = "pill", className }: BuiltByProps) {
  if (variant === "inline") {
    return (
      <a
        href={PORTFOLIO_URL}
        target="_blank"
        rel="noopener noreferrer"
        title="Visit Alton's portfolio"
        className={cn(
          "group inline-flex items-center gap-1 rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring",
          className
        )}
      >
        Built by Alton
        <ArrowUpRight
          className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          aria-hidden
        />
        <span className="sr-only">(opens my portfolio in a new tab)</span>
      </a>
    )
  }

  return (
    <a
      href={PORTFOLIO_URL}
      target="_blank"
      rel="noopener noreferrer"
      title="Visit my portfolio"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-full bg-blue-700 py-1 pr-3.5 pl-1 text-sm text-white shadow-sm outline-none transition-colors hover:bg-blue-800 focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:bg-blue-600 dark:hover:bg-blue-500",
        className
      )}
    >
      <span
        className="flex size-7 items-center justify-center rounded-full bg-white text-xs font-semibold text-blue-700 dark:text-blue-600"
        aria-hidden
      >
        AO
      </span>
      <span className="text-blue-100">
        Built by <span className="font-semibold text-white">Alton</span>
      </span>
      <ArrowUpRight
        className="size-4 text-blue-100 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white"
        aria-hidden
      />
      <span className="sr-only">(opens portfolio in a new tab)</span>
    </a>
  )
}