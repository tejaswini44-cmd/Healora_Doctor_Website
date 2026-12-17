import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
}

export async function GET(request: NextRequest) {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)

    // First, let's check what columns exist in the patients table
    const [patientColumns] = await connection.execute("DESCRIBE patients")

    // Get all patients with basic info
    const [patients] = await connection.execute("SELECT * FROM patients ORDER BY id")

    // Get all visits with their symptoms
    const [visits] = await connection.execute(
      "SELECT patient_id, visit_date, symptoms, diagnosis FROM visits ORDER BY patient_id, visit_date DESC",
    )

    // Show detailed breakdown for each patient
    const patientAnalysis = (patients as any[]).map((patient) => {
      const patientVisits = (visits as any[]).filter((visit) => visit.patient_id === patient.id)
      const latestVisit = patientVisits.length > 0 ? patientVisits[0] : null

      return {
        id: patient.id,
        name: patient.name,
        patient_symptoms: patient.symptoms || null,
        patient_has_symptoms_column: "symptoms" in patient,
        total_visits: patientVisits.length,
        latest_visit: latestVisit
          ? {
              date: latestVisit.visit_date,
              symptoms: latestVisit.symptoms,
              diagnosis: latestVisit.diagnosis,
            }
          : null,
        all_visits: patientVisits.map((v) => ({
          date: v.visit_date,
          symptoms: v.symptoms,
          diagnosis: v.diagnosis,
        })),
      }
    })

    return NextResponse.json({
      success: true,
      patient_table_columns: patientColumns,
      raw_patients: patients,
      raw_visits: visits,
      patient_analysis: patientAnalysis,
      message: "Detailed raw data from database with table structure",
    })
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message,
    })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
