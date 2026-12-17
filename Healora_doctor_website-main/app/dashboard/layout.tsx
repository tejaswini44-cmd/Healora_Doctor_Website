"use client"

import type React from "react"
import { useState, Suspense, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { User, ChevronDown, Settings, Moon, Sun, LogOut, Menu, X } from "lucide-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { useToast } from "@/hooks/use-toast"
import ErrorBoundary from "@/components/error-boundary"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const { toast } = useToast()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // Ensure component is mounted before accessing theme
  useEffect(() => {
    setMounted(true)
  }, [])

  const handleLogout = () => {
    // Remove the token from localStorage instead of cookies for now
    if (typeof window !== "undefined") {
      localStorage.removeItem("token")
    }

    toast({
      title: "Logged out",
      description: "You have been successfully logged out.",
    })

    // Redirect to login page
    router.push("/")
  }

  const toggleTheme = () => {
    if (mounted) {
      setTheme(theme === "dark" ? "light" : "dark")
    }
  }

  if (!mounted) {
    return null // Prevent hydration mismatch
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-teal-600 dark:bg-gray-800 px-4 shadow-md md:px-6">
        <div className="flex items-center gap-2">
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden text-white hover:bg-teal-500 dark:hover:bg-gray-700"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 bg-white dark:bg-gray-800">
              <div className="flex h-16 items-center border-b px-4 bg-teal-600 dark:bg-gray-800 text-white">
                <Link href="/dashboard" className="flex items-center gap-2">
                  {/* Logo container for dashboard sidebar - horizontal version */}
                  <div className="flex h-8 w-36 items-center justify-center">
                    <img src="/logo-horizontal.jpg" alt="HEALORA" className="h-auto w-full object-contain" />
                  </div>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-auto text-white hover:bg-teal-500 dark:hover:bg-gray-700"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <X className="h-5 w-5" />
                  <span className="sr-only">Close</span>
                </Button>
              </div>
              <nav className="grid gap-1 p-4 bg-white dark:bg-gray-800">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-white"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <Link
                  href="/dashboard/nurse-management"
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-white"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Nurse Management
                </Link>
              </nav>
            </SheetContent>
          </Sheet>

          <Link href="/dashboard" className="flex items-center">
            {/* Logo container for dashboard header - horizontal version */}
            <div className="flex h-8 w-36 items-center justify-center">
              <img src="/logo-horizontal.jpg" alt="HEALORA" className="h-auto w-full object-contain" />
            </div>
          </Link>
        </div>

        {/* Navigation options moved to right side */}
        <div className="flex items-center">
          <nav className="hidden md:flex items-center mr-4">
            <Link
              href="/dashboard"
              className="text-sm font-medium text-white hover:text-teal-100 transition-colors mr-4"
            >
              Dashboard
            </Link>
            <Link
              href="/dashboard/nurse-management"
              className="text-sm font-medium text-white hover:text-teal-100 transition-colors mr-4"
            >
              Nurse Management
            </Link>
          </nav>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="flex items-center gap-1 text-white hover:bg-teal-500 dark:hover:bg-gray-700"
              >
                <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-teal-100 dark:bg-gray-700">
                  <User className="h-5 w-5 text-teal-600 dark:text-gray-300" />
                </div>
                <div className="hidden text-left md:block max-w-[120px] truncate">
                  <p className="text-sm font-medium text-white truncate">Dr. Aisha khan</p>
                  <p className="text-xs text-teal-100 dark:text-gray-400 truncate">Cardiologist</p>
                </div>
                <ChevronDown className="h-4 w-4 text-teal-100 dark:text-gray-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-56 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
            >
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings" className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={toggleTheme}
                className="flex items-center gap-2 text-gray-900 dark:text-gray-100"
              >
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-gray-200 dark:bg-gray-700" />
              <DropdownMenuItem
                onClick={handleLogout}
                className="flex items-center gap-2 text-red-500 dark:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto p-4 md:p-6">
        <ErrorBoundary>
          <Suspense
            fallback={
              <div className="flex items-center justify-center p-8">
                <div className="text-gray-600 dark:text-gray-400">Loading...</div>
              </div>
            }
          >
            {children}
          </Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}
