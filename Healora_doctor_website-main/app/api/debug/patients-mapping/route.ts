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

    // Get all patients with their IDs
    const [patients] = await connection.execute("SELECT * FROM patients ORDER BY id")

    // Get all visits with patient mapping
    const [visits] = await connection.execute(`
      SELECT 
        patient_id,
        visit_date,
        symptoms,
        diagnosis,
        ROW_NUMBER() OVER (PARTITION BY patient_id ORDER BY visit_date DESC) as rn
      FROM visits
      ORDER BY patient_id, visit_date DESC
    `)

    // Show the mapping
    const patientMapping = (patients as any[]).map((patient) => ({
      id: patient.id,
      patient_id: patient.patient_id,
      name: patient.name,
      hasVisits: (visits as any[]).some((v) => v.patient_id === patient.id),
    }))

    const visitMapping = (visits as any[])
      .filter((v) => v.rn === 1)
      .map((visit) => ({
        patient_id: visit.patient_id,
        visit_date: visit.visit_date,
        symptoms: visit.symptoms,
        diagnosis: visit.diagnosis,
        patientName: (patients as any[]).find((p) => p.id === visit.patient_id)?.name || "Unknown",
      }))

    return NextResponse.json({
      success: true,
      data: {
        patients: patientMapping,
        latestVisits: visitMapping,
        totalPatients: (patients as any[]).length,
        totalVisits: (visits as any[]).length,
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
