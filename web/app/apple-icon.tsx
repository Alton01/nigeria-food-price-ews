import { ImageResponse } from "next/og"

import { WheatTile } from "@/lib/brand"

export const size = { width: 180, height: 180 }
export const contentType = "image/png"

export default function AppleIcon() {
  // iPhones round the corners themselves, so the tile fills the square
  return new ImageResponse(<WheatTile size={180} radius={0} />, size)
}