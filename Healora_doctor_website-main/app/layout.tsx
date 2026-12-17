import type React from "react"
import type { Metadata } from "next"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { CookiesProviderWrapper } from "@/components/cookies-provider"

export const metadata: Metadata = {
  title: "MedCare Portal",
  description: "Healthcare Management System",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <CookiesProviderWrapper>
          <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
            {children}
          </ThemeProvider>
        </CookiesProviderWrapper>
      </body>
    </html>
  )
}