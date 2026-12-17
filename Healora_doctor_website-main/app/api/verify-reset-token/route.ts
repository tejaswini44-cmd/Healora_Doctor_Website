import { type NextRequest, NextResponse } from "next/server"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders })
}

export async function POST(request: NextRequest) {
  console.log("=== VERIFY RESET TOKEN API CALLED ===")

  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    let body
    try {
      body = await request.json()
    } catch (parseError) {
      console.error("JSON parse error:", parseError)
      return NextResponse.json(
        {
          success: false,
          message: "Invalid request format",
        },
        { status: 400, headers },
      )
    }

    const { token } = body

    if (!token) {
      return NextResponse.json(
        {
          success: false,
          message: "Token is required",
        },
        { status: 400, headers },
      )
    }

    console.log("Verifying reset token:", token.substring(0, 10) + "...")

    // For demo purposes, we'll accept any token that's at least 32 characters
    // In a real app, you'd validate against stored tokens in the database
    if (token.length >= 32) {
      return NextResponse.json(
        {
          success: true,
          message: "Token is valid",
          data: {
            tokenValid: true,
            email: "doctor@example.com", // In real app, get from token
          },
        },
        { headers },
      )
    } else {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid or expired token",
        },
        { status: 400, headers },
      )
    }
  } catch (error: any) {
    console.error("=== VERIFY RESET TOKEN API ERROR ===", error)

    return NextResponse.json(
      {
        success: false,
        message: "Could not verify token. Please try again.",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }
}
