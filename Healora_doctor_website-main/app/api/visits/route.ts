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

export async function POST(request: NextRequest) {
  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }
    const body = await request.json()

    const { patient_id, visit_date, diagnosis, treatment, notes, symptoms, vitals } = body

    console.log("Creating visit with data:", { patient_id, visit_date, diagnosis, treatment, notes, symptoms, vitals })

    if (!patient_id) {
      return NextResponse.json({ success: false, message: "Patient ID is required" }, { status: 400, headers })
    }

    const mysql = require("mysql2/promise")

    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "root",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)

    // Find patient ID - handle both numeric ID and string patient_id
    let patientNumericId

    // First try to find by numeric ID
    let [patient] = await connection.execute("SELECT id FROM patients WHERE id = ?", [patient_id])

    // If not found, try to find by patient_id string
    if (!patient || patient.length === 0) {
      ;[patient] = await connection.execute("SELECT id FROM patients WHERE patient_id = ?", [patient_id])
    }

    if (!patient || patient.length === 0) {
      await connection.end()
      return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404, headers })
    }

    patientNumericId = patient[0].id

    // Insert new visit
    const [result] = await connection.execute(
      `INSERT INTO visits (
        patient_id, doctor_id, created_at, updated_at
      ) VALUES (?, ?, NOW(), NOW())`,
      [patientNumericId, null], // doctor_id can be null for now
    )

    const visitId = result.insertId
    console.log("Created new visit with ID:", visitId)

    // If vitals were provided, save them
    if (vitals) {
      try {
        // Extract numeric values from vitals
        const temperature = vitals.temperature
          ? Number.parseFloat(vitals.temperature.toString().replace(/[^\d.]/g, ""))
          : null
        const heart_rate = vitals.heart_rate
          ? Number.parseInt(vitals.heart_rate.toString().replace(/[^\d]/g, ""))
          : null
        const blood_pressure = vitals.blood_pressure || null
        const weight = vitals.weight ? Number.parseFloat(vitals.weight.toString().replace(/[^\d.]/g, "")) : null
        const height = vitals.height ? Number.parseFloat(vitals.height.toString().replace(/[^\d.]/g, "")) : null

        console.log("Processing vitals:", {
          visit_id: visitId,
          patient_id: patientNumericId,
          temperature,
          heart_rate,
          blood_pressure,
          weight,
          height,
          symptoms,
        })

        // Insert new vitals
        await connection.execute(
          `INSERT INTO vitals (
            visit_id, patient_id, temperature, heart_rate, blood_pressure, weight, height, symptoms, recorded_by, recorded_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            visitId,
            patientNumericId,
            temperature,
            heart_rate,
            blood_pressure,
            weight,
            height,
            symptoms || null,
            "System",
          ],
        )
        console.log("Created new vitals for visit ID:", visitId)
      } catch (vitalsError) {
        console.error("Error saving vitals:", vitalsError)
        // Continue with the response even if vitals saving fails
      }
    }

    // Update patient's last visit date
    await connection.execute("UPDATE patients SET last_visit = CURDATE() WHERE id = ?", [patientNumericId])

    await connection.end()

    return NextResponse.json(
      {
        success: true,
        message: "Visit created successfully",
        data: {
          id: visitId,
          patient_id: patientNumericId,
          visit_date: new Date().toISOString().split("T")[0],
          diagnosis: diagnosis || "General Checkup",
          treatment: treatment || "As prescribed",
          notes: notes || "Visit completed",
          symptoms: symptoms || "No symptoms recorded",
        },
      },
      { headers },
    )
  } catch (error: any) {
    console.error("Error creating visit:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create visit",
        error: error.message,
      },
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    )
  }
}
