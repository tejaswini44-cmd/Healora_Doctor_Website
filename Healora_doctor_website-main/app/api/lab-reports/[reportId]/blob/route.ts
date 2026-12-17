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

    // Query to get the blob data from the database
    const [rows] = await connection.execute(
      `SELECT report_data, report_name, report_type 
       FROM lab_reports 
       WHERE id = ?`,
      [reportId],
    )

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "Lab report not found" }, { status: 404 })
    }

    const { report_data, report_name, report_type } = rows[0]

    if (!report_data) {
      return NextResponse.json({ error: "No file data found for this report" }, { status: 404 })
    }

    // Convert the blob data to a Buffer if it's not already
    const buffer = Buffer.isBuffer(report_data) ? report_data : Buffer.from(report_data)

    // Set appropriate headers for PDF
    const headers = new Headers()
    headers.set("Content-Type", "application/pdf")
    headers.set("Content-Disposition", `inline; filename="${report_name}"`)
    headers.set("Cache-Control", "public, max-age=3600")

    return new NextResponse(buffer, {
      status: 200,
      headers,
    })
  } catch (error) {
    console.error("Error fetching lab report blob:", error)
    return NextResponse.json({ error: "Failed to fetch lab report" }, { status: 500 })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
