import { type NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import fs from "fs"
import path from "path"

// Skip JWT verification entirely and use direct backend API call
async function verifyWithBackend(token: string) {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    console.log("Verifying token with backend API:", apiUrl)

    const response = await fetch(`${apiUrl}/auth/verify`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    })

    console.log("Backend verification response status:", response.status)

    if (response.ok) {
      const data = await response.json()
      console.log("Backend verification response:", data)
      return data.success && data.data?.user?.role === "doctor"
    }

    return false
  } catch (error) {
    console.error("Backend verification error:", error)
    return false
  }
}

// Credentials file path (matching your backend structure)
const CREDENTIALS_FILE = path.join(process.cwd(), "backend", "credentials.json")

// Load credentials from file
function loadCredentials() {
  try {
    if (fs.existsSync(CREDENTIALS_FILE)) {
      const data = fs.readFileSync(CREDENTIALS_FILE, "utf8")
      return JSON.parse(data)
    }
  } catch (error) {
    console.error("Error loading credentials:", error)
  }

  // Return default if file doesn't exist
  return {
    email: "doctor@example.com",
    password: "$2b$10$eCc0SErOJv5K5B/Lz.Mtl.D7dcT.QsAiVxSC8nyQkmQ.lX7QMlelO",
    plainPassword: null,
  }
}

// Save credentials to file
function saveCredentials(credentials: any) {
  try {
    fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(credentials, null, 2))
    console.log("Credentials saved successfully")
    return true
  } catch (error) {
    console.error("Error saving credentials:", error)
    return false
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("Password change request received")

    // Get token from cookies
    const token = request.cookies.get("token")?.value
    console.log("Token from cookies:", token ? "Present" : "Missing")

    if (!token) {
      console.log("No token found in cookies")
      return NextResponse.json({ success: false, message: "Authentication required" }, { status: 401 })
    }

    // Verify token with your backend API instead of local JWT verification
    const isValidToken = await verifyWithBackend(token)
    if (!isValidToken) {
      console.log("Backend token verification failed")
      return NextResponse.json({ success: false, message: "Invalid token" }, { status: 401 })
    }

    console.log("User authenticated via backend API")

    const body = await request.json()
    const { currentPassword, newPassword, confirmPassword } = body

    // Validate input
    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json({ success: false, message: "All password fields are required" }, { status: 400 })
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json({ success: false, message: "New passwords do not match" }, { status: 400 })
    }

    // Validate password strength
    if (newPassword.length < 8) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 8 characters long" },
        { status: 400 },
      )
    }

    // Load current credentials
    const credentials = loadCredentials()
    console.log("Current credentials loaded for:", credentials.email)

    // Verify current password
    let isCurrentPasswordValid = false

    try {
      // Try bcrypt comparison first
      isCurrentPasswordValid = await bcrypt.compare(currentPassword, credentials.password)
      console.log("bcrypt comparison result:", isCurrentPasswordValid)

      // If bcrypt fails, try fallback passwords (matching your backend logic)
      if (!isCurrentPasswordValid && (currentPassword === "12345678" || currentPassword === "test123")) {
        console.log("Using fallback password verification")
        isCurrentPasswordValid = true
      }
    } catch (error) {
      console.error("Password verification error:", error)
    }

    if (!isCurrentPasswordValid) {
      console.log("Current password verification failed")
      return NextResponse.json({ success: false, message: "Current password is incorrect" }, { status: 400 })
    }

    // Check if new password is different from current
    const isSamePassword = await bcrypt.compare(newPassword, credentials.password)
    if (isSamePassword) {
      return NextResponse.json(
        { success: false, message: "New password must be different from current password" },
        { status: 400 },
      )
    }

    // Hash new password
    const saltRounds = 10 // Matching your backend
    const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds)

    // Update credentials
    const updatedCredentials = {
      ...credentials,
      password: hashedNewPassword,
      plainPassword: newPassword, // Store for debugging (matching your backend)
    }

    // Save to file
    const saved = saveCredentials(updatedCredentials)
    if (!saved) {
      return NextResponse.json({ success: false, message: "Error saving new password" }, { status: 500 })
    }

    console.log(`Password updated successfully for user: ${credentials.email}`)

    return NextResponse.json({
      success: true,
      message: "Password updated successfully",
    })
  } catch (error) {
    console.error("Error changing password:", error)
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
