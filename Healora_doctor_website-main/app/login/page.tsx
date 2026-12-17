"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Mail, Lock, Eye, EyeOff } from "lucide-react"
import Link from "next/link"
import { useCookies } from "react-cookie"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function LoginPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState("") // Pre-filled for convenience
  const [password, setPassword] = useState("")
  const [rememberMe, setRememberMe] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [cookies, setCookie, removeCookie] = useCookies(["token"])
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [debugInfo, setDebugInfo] = useState<any>(null)

  // Check for expired token or other messages from URL params
  useEffect(() => {
    const expired = searchParams.get("expired")
    const reset = searchParams.get("reset")

    if (expired === "true") {
      setErrorMessage("Your session has expired. Please login again.")
      // Clear any existing tokens
      localStorage.removeItem("token")
      removeCookie("token", { path: "/" })
    }

    if (reset === "success") {
      setSuccessMessage("Password reset successful! Please login with your new password.")
    }

    // Fetch debug info
    fetchDebugInfo()
  }, [searchParams, removeCookie])

  // Fetch debug info
  const fetchDebugInfo = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      const response = await fetch(`${apiUrl}/auth/debug`)
      if (response.ok) {
        const data = await response.json()
        setDebugInfo(data)
        console.log("Debug info:", data)
      }
    } catch (error) {
      console.error("Error fetching debug info:", error)
    }
  }

  // Clear error message when email or password changes
  useEffect(() => {
    if (errorMessage) {
      setErrorMessage("")
    }
  }, [email, password])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMessage("")
    setSuccessMessage("")

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      console.log("Logging in with API:", apiUrl)
      console.log("Login credentials:", { email, passwordLength: password.length })

      const response = await fetch(`${apiUrl}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()
      console.log("Login response status:", response.status)
      console.log("Login response data:", data)

      if (response.ok && data.success) {
        // Set cookie expiration based on "Remember Me" option
        const maxAge = rememberMe ? 7 * 24 * 60 * 60 : 24 * 60 * 60 // 7 days or 24 hours

        // Store token in cookie
        setCookie("token", data.data.token, {
          path: "/",
          maxAge: maxAge,
          sameSite: "strict",
          secure: process.env.NODE_ENV === "production",
        })

        // Store token in localStorage as backup
        localStorage.setItem("token", data.data.token)

        // Also store the remember me preference
        localStorage.setItem("rememberMe", rememberMe ? "true" : "false")

        // Show success message with green background
        setSuccessMessage("Logging in successfully!")

        // Force navigation to dashboard
        setTimeout(() => {
          window.location.href = "/dashboard"
        }, 1500)
      } else {
        // Check if the error is due to wrong email
        if (data.message && data.message.includes("Email")) {
          setErrorMessage("Email not recognized. Please use the correct doctor email.")
        } else {
          setErrorMessage(data.message || "Invalid password. Please try again.")
        }
      }
    } catch (error) {
      console.error("Error during login:", error)
      setErrorMessage("Could not connect to the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-green-50 dark:bg-black dark:from-transparent dark:to-transparent p-4">
      <Card className="w-full max-w-md shadow-lg dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="space-y-1 text-center pb-2">
          {/* Logo for login page - vertical version */}
          <div className="mx-auto flex items-center justify-center">
            <img src="/logo-vertical.jpg" alt="HEALORA" className="h-auto w-48 object-contain" />
          </div>
        </CardHeader>
        <CardContent>
          {errorMessage && (
            <Alert variant="destructive" className="mb-4 bg-red-100 text-red-800 border-red-400">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {successMessage && (
            <Alert className="mb-4 bg-green-100 text-green-800 border-green-400">
              <AlertDescription>{successMessage}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="dark:text-gray-300">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="email"
                  placeholder="doctor@example.com"
                  type="email"
                  className="pl-10 dark:bg-gray-800 dark:border-gray-700"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="dark:text-gray-300">
                  Password
                </Label>
                <Link
                  href="/forgot-password"
                  className="text-xs text-teal-600 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
                >
                  Forgot Password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  className="pl-10 pr-10 dark:bg-gray-800 dark:border-gray-700"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-10 w-10 text-gray-400"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  <span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>
                </Button>
              </div>
              
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="remember"
                checked={rememberMe}
                onCheckedChange={(checked) => setRememberMe(checked === true)}
              />
              <Label
                htmlFor="remember"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 dark:text-gray-300"
              >
                Remember me
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full bg-teal-600 hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-600"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          
        </CardContent>
        <CardFooter className="flex justify-center text-xs text-gray-500 dark:text-gray-400">
          © {new Date().getFullYear()} All rights reserved.
        </CardFooter>
      </Card>
    </div>
  )
}
