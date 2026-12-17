import { type NextRequest, NextResponse } from "next/server"
import { getPool } from "@/lib/db"
import type { RowDataPacket } from "mysql2"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string; date: string }> }) {
  // Await params before accessing properties (Next.js 15 requirement)
  const { patientId, date } = await params

  if (!patientId || !date) {
    return NextResponse.json({ error: "Patient ID and date are required" }, { status: 400 })
  }

  console.log(`Fetching lab reports for patient: ${patientId} on date: ${date}`)

  const pool = getPool()
  let connection

  try {
    connection = await pool.getConnection()
    console.log("DB Connection successful for lab reports by date")

    // Get lab reports for this patient on this specific date
    const [reports] = await connection.execute<RowDataPacket[]>(
      `SELECT 
        id, 
        patient_id, 
        visit_id, 
        report_name, 
        report_type, 
        LENGTH(report_data) as data_size,
        uploaded_at
      FROM lab_reports 
      WHERE patient_id = ?
      AND DATE(uploaded_at) = ?
      ORDER BY uploaded_at DESC`,
      [patientId, date],
    )

    console.log(`Found ${reports.length} lab reports for patient ${patientId} on ${date}`)
    console.log("Lab reports data:", reports)

    const formattedReports = reports.map((report) => ({
      id: report.id,
      patient_id: report.patient_id,
      visit_id: report.visit_id,
      name: report.report_name,
      report_name: report.report_name,
      file_type: report.report_type,
      report_type: report.report_type,
      data_size: report.data_size,
      uploaded_at: report.uploaded_at,
      created_at: report.uploaded_at, // For compatibility
      status: "Completed",
    }))

    console.log("Formatted reports being returned:", formattedReports)
    return NextResponse.json(formattedReports)
  } catch (error: any) {
    console.error("Error fetching lab reports by date:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch lab reports",
        details: error.message,
        code: error.code,
        sqlMessage: error.sqlMessage,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      connection.release()
      console.log("Database connection closed")
    }
  }
}
