import { NextResponse } from "next/server"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function GET() {
  console.log("=== DEBUG API PROXY CALLED ===")

  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    // Forward the request to the backend server
    const backendResponse = await fetch(`${BACKEND_URL}/api/auth/debug`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (backendResponse.ok) {
      const data = await backendResponse.json()
      return NextResponse.json(data, { headers })
    } else {
      // If backend doesn't have this endpoint, return a simple response
      return NextResponse.json(
        {
          success: true,
          message: "Debug endpoint working",
          data: {
            email: "doctor@example.com",
            testPassword: "admin123",
            backendUrl: BACKEND_URL,
            backendStatus: "Connected",
          },
        },
        { headers },
      )
    }
  } catch (error: any) {
    console.error("=== DEBUG API PROXY ERROR ===", error)

    return NextResponse.json(
      {
        success: false,
        message: "Debug info not available",
        error: error.message,
        data: {
          email: "doctor@example.com",
          testPassword: "admin123",
          backendUrl: BACKEND_URL,
          backendStatus: "Disconnected",
        },
      },
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }
}
