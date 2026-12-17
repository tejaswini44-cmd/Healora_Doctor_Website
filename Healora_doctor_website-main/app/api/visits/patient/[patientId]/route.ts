import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  try {
    const { patientId } = await params
    console.log(`API: Proxying visits request for patient ${patientId}`)

    const backendUrl = process.env.BACKEND_URL || "http://localhost:5000"

    const response = await fetch(`${backendUrl}/api/visits/patient/${patientId}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    })

    if (!response.ok) {
      console.error(`Backend responded with status: ${response.status}`)
      return NextResponse.json(
        {
          success: false,
          data: [],
          message: "Failed to fetch visits from backend",
        },
        { status: response.status },
      )
    }

    const data = await response.json()
    console.log(`Successfully fetched ${data.data?.length || 0} visits`)

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error proxying visits request:", error)
    return NextResponse.json(
      {
        success: false,
        data: [],
        message: "Failed to fetch visits",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
