import { type NextRequest, NextResponse } from "next/server"

// Simple approach - call your backend's reset password endpoint directly
export async function POST(request: NextRequest) {
  try {
    console.log("=== Password Change API Called ===")
    console.log("Request URL:", request.url)
    console.log("Request method:", request.method)

    const body = await request.json()
    console.log("Request body received:", {
      hasCurrentPassword: !!body.currentPassword,
      hasNewPassword: !!body.newPassword,
      hasConfirmPassword: !!body.confirmPassword,
    })

    const { currentPassword, newPassword, confirmPassword } = body

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      console.log("Validation failed: Missing required fields")
      return NextResponse.json(
        {
          success: false,
          message: "All password fields are required",
        },
        { status: 400 },
      )
    }

    if (newPassword !== confirmPassword) {
      console.log("Validation failed: Passwords don't match")
      return NextResponse.json(
        {
          success: false,
          message: "New passwords do not match",
        },
        { status: 400 },
      )
    }

    // Validate password strength
    if (newPassword.length < 8) {
      console.log("Validation failed: Password too short")
      return NextResponse.json(
        {
          success: false,
          message: "Password must be at least 8 characters long",
        },
        { status: 400 },
      )
    }

    // Check if backend is running
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    console.log("Using API URL:", apiUrl)

    // Test backend connection first
    try {
      console.log("Testing backend connection...")
      const testResponse = await fetch(`${apiUrl}/auth/debug`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!testResponse.ok) {
        console.log("Backend connection test failed:", testResponse.status)
        return NextResponse.json(
          {
            success: false,
            message: "Backend server is not responding. Please ensure your Express server is running on port 5000.",
          },
          { status: 503 },
        )
      }

      console.log("Backend connection successful")
    } catch (connectionError) {
      console.error("Backend connection error:", connectionError)
      return NextResponse.json(
        {
          success: false,
          message: "Cannot connect to backend server. Please ensure your Express server is running on port 5000.",
        },
        { status: 503 },
      )
    }

    // First verify current password by attempting a login
        // First verify current password by attempting a login
    console.log("Verifying current password with login attempt...")
    const loginResponse = await fetch(`${apiUrl}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "admin@hospital.com", // Verifying current password for doctor@example.com
        password: currentPassword,   // Using the currentPassword you entered
      }),
    })

    const loginData = await loginResponse.json()

    if (!loginResponse.ok || !loginData.success) {
      console.log("Current password verification failed") // This is where it fails
      return NextResponse.json({ success: false, message: "Current password is incorrect" }, { status: 400 })
    }

    console.log("Current password verified, updating to new password...")

    // Now update the password using your backend's reset endpoint
        // Now update the password using your backend's reset endpoint
    const resetResponse = await fetch(`${apiUrl}/auth/reset-password-direct`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "admin@hospital.com", // You changed this from doctor@example.com
        password: newPassword,
      }),
    })

    const resetData = await resetResponse.json()

    if (!resetResponse.ok || !resetData.success) {
      console.log("Password reset failed:", resetData)
      return NextResponse.json(
        {
          success: false,
          message: resetData.message || "Failed to update password",
        },
        { status: 500 },
      )
    }

    console.log("Password updated successfully via backend API")

    return NextResponse.json({
      success: true,
      message: "Password updated successfully",
    })
  } catch (error) {
    console.error("Error in simple password change:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update password",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
