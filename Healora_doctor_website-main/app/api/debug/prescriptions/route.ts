import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  let connection
  try {
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get("patientId")

    console.log(`Debug: Checking prescriptions for patient ${patientId}`)

    // Connect to the database
    const mysql = require("mysql2/promise")

    connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || "localhost",
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "root",
      database: process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
    })

    console.log("Debug: Connected to database successfully")

    // Get all prescriptions for this patient
    const [prescriptions] = await connection.execute(
      "SELECT * FROM prescriptions WHERE patient_id = ? OR patient_id = (SELECT id FROM patients WHERE patient_id = ?)",
      [patientId, patientId],
    )

    console.log("Debug: Found prescriptions:", prescriptions)

    // Get all medications for these prescriptions
    const prescriptionIds = prescriptions.map((p: any) => p.id)
    let medications = []

    if (prescriptionIds.length > 0) {
      const placeholders = prescriptionIds.map(() => "?").join(",")
      const [medicationResults] = await connection.execute(
        `SELECT * FROM medications WHERE prescription_id IN (${placeholders})`,
        prescriptionIds,
      )
      medications = medicationResults
    }

    console.log("Debug: Found medications:", medications)

    return NextResponse.json({
      success: true,
      debug: true,
      data: {
        prescriptions,
        medications,
        patientId,
        prescriptionIds,
      },
    })
  } catch (error) {
    console.error("Debug error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      try {
        await connection.end()
      } catch (closeError) {
        console.error("Error closing database connection:", closeError)
      }
    }
  }
}
