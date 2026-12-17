import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  let connection: any = null

  try {
    const { patientId } = await params
    console.log(`Debug: Fetching vitals for patient ${patientId}`)

    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
    })

    console.log("Database connection established")

    // Convert patient ID
    let numericPatientId = patientId
    if (patientId.startsWith("PAT")) {
      numericPatientId = patientId.replace("PAT", "").replace(/^0+/, "") || "1"
    }

    console.log("Converted patient ID:", numericPatientId)

    // Check if vitals table exists
    const [tableCheck] = await connection.execute(`
      SELECT COUNT(*) as table_exists 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vitals'
    `)

    const tableExists = (tableCheck as any[])[0]?.table_exists > 0

    if (!tableExists) {
      return NextResponse.json({
        success: false,
        message: "Vitals table does not exist",
        debug: {
          patientId,
          numericPatientId,
          tableExists: false,
        },
      })
    }

    // Get table schema
    const [schema] = await connection.execute(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vitals'
      ORDER BY ORDINAL_POSITION
    `)

    // Get all vitals for this patient
    const [allVitals] = await connection.execute("SELECT * FROM vitals WHERE patient_id = ? ORDER BY created_at DESC", [
      numericPatientId,
    ])

    // Get vitals count
    const [countResult] = await connection.execute("SELECT COUNT(*) as total_count FROM vitals WHERE patient_id = ?", [
      numericPatientId,
    ])

    const totalCount = (countResult as any[])[0]?.total_count || 0

    return NextResponse.json({
      success: true,
      debug: {
        patientId,
        numericPatientId,
        tableExists: true,
        totalVitalsCount: totalCount,
        schema: schema,
        allVitals: allVitals,
      },
      message: `Found ${totalCount} vitals records for patient ${patientId}`,
    })
  } catch (error) {
    console.error("Debug vitals error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Failed to debug vitals",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
