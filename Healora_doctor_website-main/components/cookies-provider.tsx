// components/cookies-provider.tsx
"use client"
import type React from "react"
import { CookiesProvider } from "react-cookie"

export function CookiesProviderWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  return <CookiesProvider>{children}</CookiesProvider>
}