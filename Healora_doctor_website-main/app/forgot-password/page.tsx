"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Mail, ArrowLeft, Lock, Eye, EyeOff } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function ForgotPasswordPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [email, setEmail] = useState("") // Pre-filled for convenience
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [emailVerified, setEmailVerified] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [debugInfo, setDebugInfo] = useState<any>(null)

  // Fetch debug info on load
  // const fetchDebugInfo = async () => {
  //   try {
  //     const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
  //     const response = await fetch(`${apiUrl}/auth/debug`)
  //     if (response.ok) {
  //       const data = await response.json()
  //       setDebugInfo(data)
  //       console.log("Debug info:", data)
  //     }
  //   } catch (error) {
  //     console.error("Error fetching debug info:", error)
  //   }
  // }

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMessage("")
    setSuccessMessage("")

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      console.log("Verifying email with API:", apiUrl)

      const response = await fetch(`${apiUrl}/auth/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      })

      const data = await response.json()
      console.log("Email verification response:", data)

      if (response.ok && data.success) {
        setEmailVerified(true)
        setSuccessMessage("Email verified successfully. Please enter your new password.")

        // Fetch debug info after verification
        //await fetchDebugInfo()
      } else {
        setErrorMessage("No doctor account found with this email address")
      }
    } catch (error) {
      console.error("Error verifying email:", error)
      setErrorMessage("Could not connect to the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage("")
    setSuccessMessage("")

    if (password !== confirmPassword) {
      setErrorMessage("Passwords don't match. Please make sure your passwords match.")
      return
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.")
      return
    }

    setIsSubmitting(true)

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      console.log("Resetting password with API:", apiUrl)
      console.log("Reset password data:", { email, passwordLength: password.length, password })

      const response = await fetch(`${apiUrl}/auth/reset-password-direct`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()
      console.log("Password reset response:", data)

      if (response.ok && data.success) {
        setSuccessMessage("Password reset successful! You will be redirected to the login page.")

        // Wait a moment before redirecting
        setTimeout(() => {
          router.push("/?reset=success")
        }, 3000)
      } else {
        setErrorMessage(data.message || "There was a problem resetting your password. Please try again.")
      }
    } catch (error) {
      console.error("Error during password reset:", error)
      setErrorMessage("Could not connect to the server. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-green-50 dark:bg-black dark:from-transparent dark:to-transparent p-4">
      <Card className="w-full max-w-md shadow-lg dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="space-y-1 text-center pb-2">
          {/* Logo for forgot password page - vertical version */}
          <div className="mx-auto flex items-center justify-center">
            <img src="/logo-vertical.jpg" alt="HEALORA" className="h-auto w-48 object-contain" />
          </div>
          <h2 className="text-2xl font-bold text-teal-800 dark:text-teal-400">
            {emailVerified ? "Reset Password" : "Forgot Password"}
          </h2>
          <p className="text-gray-500 dark:text-gray-400">
            {emailVerified ? "Create a new password for your account" : "Enter your email to reset your password"}
          </p>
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

          {!emailVerified ? (
            <form onSubmit={handleVerifyEmail} className="space-y-4">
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

              <Button
                type="submit"
                className="w-full bg-teal-600 hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-600"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Verifying..." : "Verify Email"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password" className="dark:text-gray-300">
                  New Password
                </Label>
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
                <p className="text-xs text-gray-500 dark:text-gray-400">Password must be at least 8 characters long.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password" className="dark:text-gray-300">
                  Confirm New Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    className="pl-10 pr-10 dark:bg-gray-800 dark:border-gray-700"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-10 w-10 text-gray-400"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    <span className="sr-only">{showConfirmPassword ? "Hide password" : "Show password"}</span>
                  </Button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-teal-600 hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-600"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Resetting..." : "Reset Password"}
              </Button>
            </form>
          )}

          <div className="text-center mt-4">
            <Link
              href="/"
              className="flex items-center justify-center gap-1 text-sm text-teal-600 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
            >
              <ArrowLeft className="h-3 w-3" />
              Back to login
            </Link>
          </div>

          {debugInfo && (
            <div className="mt-4 p-2 border border-gray-200 rounded-md bg-gray-50 text-xs">
              <p className="font-semibold">Debug Info:</p>
              <p>Email: {debugInfo.email}</p>
              <p>Password Hash: {debugInfo.passwordHash?.substring(0, 20)}...</p>
              {debugInfo.plainPassword && <p>Plain Password: {debugInfo.plainPassword}</p>}
              <p>Test Password: {debugInfo.testPassword}</p>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex justify-center text-xs text-gray-500 dark:text-gray-400">
          © {new Date().getFullYear()} All rights reserved.
        </CardFooter>
      </Card>
    </div>
  )
}
