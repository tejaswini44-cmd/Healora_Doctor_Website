import { type NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders })
}

export async function POST(request: NextRequest) {
  console.log("=== LOGIN API PROXY CALLED ===")

  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    // Get the request body
    const body = await request.json()
    console.log("Proxying login request to backend:", BACKEND_URL)

    // Forward the request to the backend server
    const backendResponse = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    })

    const data = await backendResponse.json()
    console.log("Backend response:", data)

    // Return the backend response
    return NextResponse.json(data, {
      status: backendResponse.status,
      headers,
    })
  } catch (error: any) {
    console.error("=== LOGIN API PROXY ERROR ===", error)

    return NextResponse.json(
      {
        success: false,
        message: "Could not connect to the server. Please try again.",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }
}
