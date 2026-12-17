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

    // Get the lab report with blob data
    const [rows] = await connection.execute(
      "SELECT id, patient_id, report_name, report_data, report_type, created_at FROM lab_reports WHERE id = ?",
      [reportId],
    )

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "Lab report not found" }, { status: 404 })
    }

    const report = rows[0]

    if (!report.report_data) {
      return NextResponse.json({ error: "Report data not found" }, { status: 404 })
    }

    // Return the blob data as a response
    const headers = new Headers()
    headers.set("Content-Type", report.report_type || "application/pdf")
    headers.set("Content-Disposition", `inline; filename="${report.report_name}"`)

    return new Response(report.report_data, {
      status: 200,
      headers,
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
