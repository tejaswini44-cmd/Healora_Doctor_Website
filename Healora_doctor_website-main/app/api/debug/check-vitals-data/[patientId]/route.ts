import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  const { patientId } = await params

  try {
    console.log(`Debugging vitals data for patient: ${patientId}`)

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

    // Check vitals table structure
    const [tableStructure] = await connection.execute(`DESCRIBE vitals`)
    console.log("Vitals table structure:", tableStructure)

    // Check visits table structure
    const [visitsStructure] = await connection.execute(`DESCRIBE visits`)
    console.log("Visits table structure:", visitsStructure)

    // Find patient's internal ID
    let actualPatientId = patientId
    const [patientRows] = await connection.execute(
      `SELECT id, patient_id, name FROM patients WHERE patient_id = ? OR id = ?`,
      [patientId, patientId],
    )
    console.log("Patient found:", patientRows)

    if ((patientRows as any[]).length > 0) {
      actualPatientId = (patientRows as any[])[0].id
    }

    // Check all vitals for this patient using only existing columns
    const vitalsColumns = (tableStructure as any[]).map((col: any) => col.Field)
    const [allVitals] = await connection.execute(
      `SELECT * FROM vitals WHERE patient_id = ? OR patient_id = ? ORDER BY id DESC LIMIT 10`,
      [actualPatientId, patientId],
    )
    console.log(`Found ${(allVitals as any[]).length} vitals records:`, allVitals)

    // Check visits table
    const [visits] = await connection.execute(
      `SELECT * FROM visits WHERE patient_id = ? OR patient_id = ? ORDER BY visit_date DESC LIMIT 10`,
      [actualPatientId, patientId],
    )
    console.log(`Found ${(visits as any[]).length} visits:`, visits)

    await connection.end()

    return NextResponse.json({
      success: true,
      patientId,
      actualPatientId,
      vitalsTableStructure: tableStructure,
      visitsTableStructure: visitsStructure,
      vitalsColumns,
      vitalsCount: (allVitals as any[]).length,
      vitalsData: allVitals,
      visitsCount: (visits as any[]).length,
      visitsData: visits,
    })
  } catch (error: any) {
    console.error("Error debugging vitals data:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to debug vitals data",
        error: error.message,
        patientId: patientId, // Fixed scope issue
      },
      { status: 500 },
    )
  }
}
