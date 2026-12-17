import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string; date: string }> }) {
  let connection: any = null

  try {
    // Await the params object as required by Next.js 15
    const { patientId, date } = await params

    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
    })

    console.log("🩺 Fetching vitals for patient:", patientId, "on date:", date)

    // Convert patient ID to numeric format
    let numericPatientId = patientId
    if (patientId.startsWith("PAT")) {
      numericPatientId = patientId.replace("PAT", "").replace(/^0+/, "") || "1"
    }

    // Get vitals for this specific date
    const [vitalsRows] = await connection.execute(
      `SELECT 
        weight,
        height, 
        blood_pressure,
        temperature,
        heart_rate,
        symptoms,
        recorded_at,
        recorded_by
      FROM vitals 
      WHERE patient_id = ? AND DATE(recorded_at) = ?
      ORDER BY recorded_at DESC LIMIT 1`,
      [numericPatientId, date],
    )

    if (Array.isArray(vitalsRows) && vitalsRows.length > 0) {
      const vitalsData = vitalsRows[0] as any
      console.log("✅ Found vitals for date:", vitalsData)

      return NextResponse.json({
        success: true,
        data: {
          symptoms: vitalsData.symptoms,
          weight: vitalsData.weight,
          height: vitalsData.height,
          blood_pressure: vitalsData.blood_pressure,
          temperature: vitalsData.temperature,
          heart_rate: vitalsData.heart_rate,
          recorded_at: vitalsData.recorded_at,
          recorded_by: vitalsData.recorded_by,
        },
        message: "Vitals retrieved successfully",
      })
    } else {
      console.log("❌ No vitals found for this date")
      return NextResponse.json({
        success: false,
        data: null,
        message: "No vitals found for this date",
      })
    }
  } catch (error: any) {
    console.error("❌ Error fetching vitals:", error)
    return NextResponse.json(
      {
        error: "Failed to fetch vitals",
        details: error.message,
        success: false,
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
