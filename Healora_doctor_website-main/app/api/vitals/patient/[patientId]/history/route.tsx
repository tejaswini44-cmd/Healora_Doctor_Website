import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  const { patientId } = await params

  try {
    console.log(`Fetching vitals history for patient: ${patientId}`)

    // Connect to database
    const mysql = require("mysql2/promise")

    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)

    // First, check what columns actually exist in the vitals table
    const [tableStructure] = await connection.execute(`DESCRIBE vitals`)
    console.log("Vitals table structure:", tableStructure)

    const columnNames = (tableStructure as any[]).map((col: any) => col.Field)
    console.log("Available columns:", columnNames)

    // Find patient's internal ID
    let actualPatientId = patientId
    if (patientId.startsWith("PAT")) {
      const [patientRows] = await connection.execute(`SELECT id FROM patients WHERE patient_id = ?`, [patientId])
      if ((patientRows as any[]).length > 0) {
        actualPatientId = (patientRows as any[])[0].id
        console.log(`Found patient internal ID: ${actualPatientId} for ${patientId}`)
      }
    }

    // Build dynamic query based on available columns
    const baseColumns = [
      "id",
      "patient_id",
      "blood_pressure",
      "heart_rate",
      "temperature",
      "weight",
      "height",
      "symptoms",
    ]
    const optionalColumns = ["recorded_at", "recorded_by", "visit_id"]

    const availableColumns = [...baseColumns, ...optionalColumns].filter((col) => columnNames.includes(col))
    console.log("Querying columns:", availableColumns)

    // Get all vitals for this patient using only existing columns
    const [vitals] = await connection.execute(
      `SELECT ${availableColumns.join(", ")} 
       FROM vitals 
       WHERE patient_id = ? OR patient_id = ?
       ORDER BY id ASC`,
      [actualPatientId, patientId],
    )

    console.log(`Found ${(vitals as any[]).length} vitals records for patient ${patientId}`)
    if ((vitals as any[]).length > 0) {
      console.log("Sample vitals data:", (vitals as any[])[0])
    }

    await connection.end()

    return NextResponse.json({
      success: true,
      data: vitals,
      patientId,
      actualPatientId,
      tableStructure,
      availableColumns,
      message: `Found ${(vitals as any[]).length} vitals records`,
    })
  } catch (error: any) {
    console.error("Error fetching vitals history:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch vitals history",
        error: error.message,
        patientId: patientId, // Fixed scope issue
      },
      { status: 500 },
    )
  }
}
