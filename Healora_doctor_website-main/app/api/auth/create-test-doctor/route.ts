// This file is part of the existing project.
// You typically run this by navigating to /api/auth/create-test-doctor in your browser
// to ensure the test doctor (doctor@example.com) exists with a known password.

import { NextResponse } from "next/server"

export async function GET() {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
    const testUserEmail = "doctor@example.com"
    const defaultPassword = "test123" // The password it will be set to

    console.log(`[CreateTestDoctor] Attempting to create/update test doctor: ${testUserEmail}`)
    console.log(`[CreateTestDoctor] Target API URL: ${apiUrl}`)

    // This endpoint should ideally call your backend to create/update the user.
    // The backend would handle hashing the password and saving it.
    // For this example, let's assume the backend has an endpoint like `/auth/ensure-test-user`

    const response = await fetch(`${apiUrl}/auth/ensure-test-user`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: testUserEmail,
        password: defaultPassword, // Sending the plain password to the backend
        fullName: "Dr. Sarah Johnson", // Optional: other details
        role: "doctor", // Optional: other details
      }),
    })

    if (!response.ok) {
      const errorData = await response.text() // Use text() in case of non-JSON error response
      console.error(`[CreateTestDoctor] Error from backend: ${response.status}`, errorData)
      throw new Error(`Backend failed to create/update test doctor. Status: ${response.status}. Response: ${errorData}`)
    }

    const result = await response.json()

    if (!result.success) {
      console.error("[CreateTestDoctor] Backend reported failure:", result.message)
      throw new Error(result.message || "Backend reported failure but provided no message.")
    }

    console.log(
      `[CreateTestDoctor] Test doctor ${testUserEmail} ensured successfully. Password set to: ${defaultPassword}`,
    )

    return NextResponse.json({
      success: true,
      message: `Test doctor ${testUserEmail} created/updated. Password is '${defaultPassword}'. You can now log in or use this as the 'Current Password' on the settings page.`,
    })
  } catch (error) {
    console.error("[CreateTestDoctor] Error:", error)
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred"
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create/update test doctor.",
        error: errorMessage,
      },
      { status: 500 },
    )
  }
}
