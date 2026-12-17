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

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  let connection
  try {
    const { patientId } = await params
    console.log(`API: Fetching latest vitals for patient ${patientId}`)

    connection = await mysql.createConnection(dbConfig)

    // Find patient ID - handle both numeric ID and string patient_id
    let patientNumericId

    // First try to find by numeric ID
    let [patient] = await connection.execute("SELECT id FROM patients WHERE id = ?", [patientId])

    // If not found, try to find by patient_id string
    if (!patient || patient.length === 0) {
      ;[patient] = await connection.execute("SELECT id FROM patients WHERE patient_id = ?", [patientId])
    }

    if (!patient || patient.length === 0) {
      return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404 })
    }

    patientNumericId = patient[0].id

    // Get the latest vitals for this patient
    const [vitals] = await connection.execute(
      `
      SELECT 
        v.*,
        CASE 
          WHEN v.temperature IS NOT NULL THEN CONCAT(v.temperature, ' °F')
          ELSE NULL
        END as temperature,
        CASE 
          WHEN v.heart_rate IS NOT NULL THEN CONCAT(v.heart_rate, ' bpm')
          ELSE NULL
        END as heart_rate,
        v.blood_pressure,
        CASE 
          WHEN v.weight IS NOT NULL THEN CONCAT(v.weight, ' kg')
          ELSE NULL
        END as weight,
        CASE 
          WHEN v.height IS NOT NULL THEN CONCAT(v.height, ' cm')
          ELSE NULL
        END as height
      FROM vitals v
      WHERE v.patient_id = ?
      ORDER BY v.recorded_at DESC, v.id DESC
      LIMIT 1
    `,
      [patientNumericId],
    )

    if (!vitals || vitals.length === 0) {
      return NextResponse.json({
        success: false,
        message: "No vitals found for this patient",
        data: null,
      })
    }

    const latestVitals = vitals[0]
    console.log("Found latest vitals:", latestVitals)

    return NextResponse.json({
      success: true,
      data: {
        heart_rate: latestVitals.heart_rate,
        blood_pressure: latestVitals.blood_pressure,
        temperature: latestVitals.temperature,
        weight: latestVitals.weight,
        height: latestVitals.height,
        symptoms: latestVitals.symptoms,
        recorded_at: latestVitals.recorded_at,
        visit_id: latestVitals.visit_id,
      },
    })
  } catch (error) {
    console.error("Error fetching latest vitals:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch vitals",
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
