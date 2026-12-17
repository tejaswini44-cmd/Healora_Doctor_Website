import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function POST(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  let connection: any = null

  try {
    const { patientId } = await params
    console.log(`🔧 Adding test vitals for patient ${patientId}`)

    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
      connectTimeout: 60000,
    }

    connection = await mysql.createConnection(dbConfig)

    // Get patient ID
    const [patients] = await connection.execute("SELECT id FROM patients WHERE patient_code = ? OR id = ?", [
      patientId,
      patientId,
    ])

    if (!Array.isArray(patients) || patients.length === 0) {
      return NextResponse.json({
        success: false,
        message: "Patient not found",
      })
    }

    const patient = patients[0] as any
    console.log("✅ Found patient ID:", patient.id)

    // Get or create a visit for today
    const today = new Date().toISOString().split("T")[0]

    const [visits] = await connection.execute("SELECT id FROM visits WHERE patient_id = ? AND DATE(visit_date) = ?", [
      patient.id,
      today,
    ])

    let visitId: number

    if (!Array.isArray(visits) || visits.length === 0) {
      // Create a new visit for today
      const [visitResult] = await connection.execute(
        "INSERT INTO visits (patient_id, visit_date, doctor_name, diagnosis, symptoms) VALUES (?, ?, ?, ?, ?)",
        [patient.id, today, "Dr. Admin", "General Checkup", "Routine examination"],
      )
      visitId = (visitResult as any).insertId
      console.log("✅ Created new visit:", visitId)
    } else {
      visitId = (visits[0] as any).id
      console.log("✅ Using existing visit:", visitId)
    }

    // Check if vitals already exist for this patient
    const [existingVitals] = await connection.execute("SELECT id FROM vitals WHERE patient_id = ?", [patient.id])

    if (Array.isArray(existingVitals) && existingVitals.length > 0) {
      return NextResponse.json({
        success: true,
        message: "Vitals already exist for this patient",
        data: existingVitals,
      })
    }

    // Insert test vitals
    const [vitalsResult] = await connection.execute(
      `INSERT INTO vitals (
        patient_id, visit_id, weight, height, blood_pressure, 
        temperature, heart_rate, symptoms, recorded_by, recorded_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        patient.id,
        visitId,
        "70.5 kg",
        "175 cm",
        "120/80 mmHg",
        "98.6°F",
        "78 bpm",
        "Patient reports feeling well, no acute symptoms",
        "Dr. Admin",
      ],
    )

    const vitalsId = (vitalsResult as any).insertId
    console.log("✅ Created vitals with ID:", vitalsId)

    // Fetch the created vitals to return
    const [newVitals] = await connection.execute("SELECT * FROM vitals WHERE id = ?", [vitalsId])

    return NextResponse.json({
      success: true,
      message: "Test vitals added successfully",
      data: Array.isArray(newVitals) ? newVitals[0] : null,
      debug: {
        patientId: patient.id,
        visitId: visitId,
        vitalsId: vitalsId,
      },
    })
  } catch (error) {
    console.error("❌ Error adding test vitals:", error)
    return NextResponse.json(
      {
        success: false,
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
