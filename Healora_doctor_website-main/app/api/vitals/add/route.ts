import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function POST(request: NextRequest) {
  let connection: any = null

  try {
    const body = await request.json()
    const { patientId, visitId, weight, height, blood_pressure, temperature, heart_rate, symptoms, recorded_by } = body

    console.log("Adding vitals:", {
      patientId,
      visitId,
      weight,
      height,
      blood_pressure,
      temperature,
      heart_rate,
      symptoms,
      recorded_by,
    })

    // Enhanced database configuration
    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
      connectTimeout: 60000,
    }

    connection = await mysql.createConnection(dbConfig)
    console.log("Database connection established for adding vitals")

    // Get patient ID from patient code if needed
    let actualPatientId = patientId
    if (typeof patientId === "string" && patientId.startsWith("PAT")) {
      const [patients] = await connection.execute("SELECT id FROM patients WHERE patient_code = ?", [patientId])
      if (Array.isArray(patients) && patients.length > 0) {
        actualPatientId = (patients[0] as any).id
      }
    }

    // Insert vitals
    const [result] = await connection.execute(
      `INSERT INTO vitals (patient_id, visit_id, weight, height, blood_pressure, temperature, heart_rate, symptoms, recorded_by, recorded_at) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        actualPatientId,
        visitId,
        weight,
        height,
        blood_pressure,
        temperature,
        heart_rate,
        symptoms,
        recorded_by || "System",
      ],
    )

    console.log("Vitals added successfully:", result)

    return NextResponse.json({
      success: true,
      message: "Vitals added successfully",
      data: {
        id: (result as any).insertId,
        patient_id: actualPatientId,
        visit_id: visitId,
        weight,
        height,
        blood_pressure,
        temperature,
        heart_rate,
        symptoms,
        recorded_by: recorded_by || "System",
      },
    })
  } catch (error) {
    console.error("Error adding vitals:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to add vitals",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
      console.log("Database connection closed")
    }
  }
}
