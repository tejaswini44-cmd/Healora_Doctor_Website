// app/reset-password/page.tsx
"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react'
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"

export default function ResetPasswordPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [isTokenValid, setIsTokenValid] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Get token from URL query parameters
    const urlToken = searchParams.get("token")
    console.log("Token from URL:", urlToken)
    
    if (urlToken) {
      setToken(urlToken)
      verifyToken(urlToken)
    } else {
      setIsLoading(false)
      toast({
        title: "Invalid request",
        description: "No reset token provided. Please request a new password reset link.",
        variant: "destructive",
      })
    }
  }, [searchParams, toast])

  const verifyToken = async (resetToken: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
      console.log("Verifying token with API:", apiUrl)
      
      const response = await fetch(`${apiUrl}/auth/verify-reset-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: resetToken }),
      })
      
      const data = await response.json()
      console.log("Token verification response:", data)
      
      if (response.ok && data.success) {
        setIsTokenValid(true)
        toast({
          title: "Token verified",
          description: "You can now reset your password.",
        })
      } else {
        toast({
          title: "Invalid or expired token",
          description: "Please request a new password reset link.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error verifying token:", error)
      toast({
        title: "Connection error",
        description: "Could not connect to the server. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (password !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure your passwords match",
        variant: "destructive",
      })
      return
    }

    if (password.length < 8) {
      toast({
        title: "Password too short",
        description: "Password must be at least 8 characters long",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'
      console.log("Resetting password with API:", apiUrl)
      
      const response = await fetch(`${apiUrl}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, password }),
      })
      
      const data = await response.json()
      console.log("Password reset response:", data)
      
      if (response.ok && data.success) {
        toast({
          title: "Password reset successful",
          description: "Your password has been reset. You can now log in with your new password.",
        })
        
        // Wait a moment before redirecting
        setTimeout(() => {
          router.push("/")
        }, 2000)
      } else {
        toast({
          title: "Reset failed",
          description: data.message || "There was a problem resetting your password. Please try again.",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error during password reset:", error)
      toast({
        title: "Connection error",
        description: "Could not connect to the server. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-green-50 dark:bg-black dark:from-transparent dark:to-transparent p-4">
        <Card className="w-full max-w-md shadow-lg dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto mb-4 flex items-center justify-center">
              <img src="/logo-vertical.jpg" alt="HEALORA" className="h-auto w-48 object-contain" />
            </div>
            <h2 className="text-2xl font-bold text-teal-800 dark:text-teal-400">Verifying Token</h2>
            <p className="text-gray-500 dark:text-gray-400">Please wait while we verify your reset token...</p>
          </CardHeader>
        </Card>
      </div>
    )
  }

  if (!isTokenValid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-green-50 dark:bg-black dark:from-transparent dark:to-transparent p-4">
        <Card className="w-full max-w-md shadow-lg dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="space-y-2 text-center">
            <div className="mx-auto mb-4 flex items-center justify-center">
              <img src="/logo-vertical.jpg" alt="HEALORA" className="h-auto w-48 object-contain" />
            </div>
            <h2 className="text-2xl font-bold text-red-600 dark:text-red-400">Invalid Token</h2>
            <p className="text-gray-500 dark:text-gray-400">Your password reset link is invalid or has expired.</p>
          </CardHeader>
          <CardContent>
            <Button 
              className="w-full bg-teal-600 hover:bg-teal-700 dark:bg-teal-700 dark:hover:bg-teal-600"
              onClick={() => router.push("/forgot-password")}
            >
              Request New Reset Link
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-50 to-green-50 dark:bg-black dark:from-transparent dark:to-transparent p-4">
      <Card className="w-full max-w-md shadow-lg dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="space-y-2 text-center">
          {/* Logo for reset password page - vertical version */}
          <div className="mx-auto mb-4 flex items-center justify-center">
            <img src="/logo-vertical.jpg" alt="HEALORA" className="h-auto w-48 object-contain" />
          </div>
          <h2 className="text-2xl font-bold text-teal-800 dark:text-teal-400">Reset Password</h2>
          <p className="text-gray-500 dark:text-gray-400">Create a new password for your account</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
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
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Password must be at least 8 characters and include a number and a special character.
              </p>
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

            <div className="text-center">
              <Link
                href="/"
                className="flex items-center justify-center gap-1 text-sm text-teal-600 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300"
              >
                <ArrowLeft className="h-3 w-3" />
                Back to login
              </Link>
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center text-xs text-gray-500 dark:text-gray-400">
          © {new Date().getFullYear()} All rights reserved.
        </CardFooter>
      </Card>
    </div>
  )
}