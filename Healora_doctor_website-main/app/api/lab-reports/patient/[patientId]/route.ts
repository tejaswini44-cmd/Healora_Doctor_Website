import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders })
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  console.log("=== LAB REPORTS BY PATIENT API CALLED ===")

  try {
    const { patientId } = await params
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    console.log(`Fetching lab reports for patient: ${patientId}`)

    // Connect directly to database
    const mysql = require("mysql2/promise")

    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)
    console.log("DB Connection successful for lab reports")

    // First, let's check what columns exist in the lab_reports table
    const [columns] = await connection.execute(`DESCRIBE lab_reports`)
    console.log("Lab reports table columns:", columns)

    // First, let's find the patient's internal ID if we have patient_id
    let actualPatientId = patientId
    if (patientId.startsWith("PAT")) {
      const [patientRows] = await connection.execute(`SELECT id FROM patients WHERE patient_id = ?`, [patientId])
      if ((patientRows as any[]).length > 0) {
        actualPatientId = (patientRows as any[])[0].id
        console.log(`Found internal patient ID: ${actualPatientId} for patient_id: ${patientId}`)
      }
    }

    // Get lab reports for this patient - using only columns that exist
    const [reports] = await connection.execute(
      `SELECT 
        id, 
        patient_id, 
        visit_id, 
        report_name, 
        report_type, 
        uploaded_at,  -- Add this line
        LENGTH(report_data) as data_size
      FROM lab_reports 
      WHERE patient_id = ? OR patient_id = ?
      ORDER BY id DESC`,
      [actualPatientId, patientId],
    )

    await connection.end()

    const labReports = (reports as any[]).map((report) => ({
      id: report.id,
      patient_id: report.patient_id,
      visit_id: report.visit_id,
      report_name: report.report_name,
      name: report.report_name, // For compatibility
      report_type: report.report_type,
      file_type: report.report_type, // For compatibility
      created_at: report.uploaded_at ? new Date(report.uploaded_at).toISOString() : new Date().toISOString(),
      data_size: report.data_size,
      status: "Completed",
    }))

    console.log(`Found ${labReports.length} lab reports for patient ${patientId}`)
    console.log("Lab reports:", labReports)

    return NextResponse.json(
      {
        success: true,
        data: labReports,
        message: `Found ${labReports.length} lab reports`,
      },
      { headers },
    )
  } catch (error: any) {
    console.error("Error fetching lab reports:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch lab reports",
        error: error.message,
      },
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    )
  }
}
