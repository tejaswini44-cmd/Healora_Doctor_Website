import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT) || 3306,
}

export async function GET(request: NextRequest) {
  let connection
  try {
    connection = await mysql.createConnection(dbConfig)

    // Get all patients
    const [patients] = await connection.execute("SELECT * FROM patients ORDER BY id")

    // Get all visits
    const [visits] = await connection.execute(`
      SELECT v.*, p.name as patient_name, p.patient_id as patient_code
      FROM visits v 
      LEFT JOIN patients p ON v.patient_id = p.id 
      ORDER BY v.created_at DESC
    `)

    // Get all vitals
    const [vitals] = await connection.execute(`
      SELECT vt.*, p.name as patient_name, p.patient_id as patient_code
      FROM vitals vt 
      LEFT JOIN patients p ON vt.patient_id = p.id 
      ORDER BY vt.recorded_at DESC
    `)

    return NextResponse.json({
      success: true,
      data: {
        patients: patients,
        visits: visits,
        vitals: vitals,
        summary: {
          totalPatients: patients.length,
          totalVisits: visits.length,
          totalVitals: vitals.length,
        },
      },
    })
  } catch (error) {
    console.error("Error in debug endpoint:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Debug query failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
