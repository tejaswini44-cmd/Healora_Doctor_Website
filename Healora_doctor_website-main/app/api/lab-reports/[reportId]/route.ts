import { type NextRequest, NextResponse } from "next/server"
import { createMonitoredConnection } from "@/lib/db-monitor"

export async function GET(request: NextRequest, { params }: { params: Promise<{ reportId: string }> }) {
  let connection: any = null

  try {
    const { reportId } = await params

    if (!reportId) {
      return NextResponse.json({ error: "Report ID is required" }, { status: 400 })
    }

    connection = await createMonitoredConnection()

    // Get the lab report by ID
    const [rows] = await connection.execute("SELECT * FROM lab_reports WHERE id = ?", [reportId])

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "Lab report not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: rows[0],
    })
  } catch (error) {
    console.error("Error fetching lab report:", error)
    return NextResponse.json({ error: "Failed to fetch lab report" }, { status: 500 })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
