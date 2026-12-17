import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  let connection: any = null

  try {
    const { patientId } = await params
    console.log(`🔍 DEBUG: Searching for vitals for patient ${patientId}`)

    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
      connectTimeout: 60000,
    }

    connection = await mysql.createConnection(dbConfig)
    console.log("✅ Database connection established")

    // First, check if patient exists
    const [patients] = await connection.execute(
      "SELECT id, patient_code, name FROM patients WHERE patient_code = ? OR id = ?",
      [patientId, patientId],
    )
    console.log("🔍 Patient search result:", patients)

    if (!Array.isArray(patients) || patients.length === 0) {
      return NextResponse.json({
        success: false,
        message: "Patient not found",
        debug: { patientId, searchedFor: patientId },
      })
    }

    const patient = patients[0] as any
    console.log("✅ Found patient:", patient)

    // Check all vitals for this patient
    const [allVitals] = await connection.execute(
      "SELECT * FROM vitals WHERE patient_id = ? ORDER BY recorded_at DESC",
      [patient.id],
    )
    console.log("🔍 All vitals for patient:", allVitals)

    // Check vitals by visit
    const [vitalsByVisit] = await connection.execute(
      `SELECT v.*, vis.visit_date, vis.id as visit_id 
       FROM vitals v 
       JOIN visits vis ON v.visit_id = vis.id 
       WHERE v.patient_id = ? 
       ORDER BY v.recorded_at DESC`,
      [patient.id],
    )
    console.log("🔍 Vitals by visit:", vitalsByVisit)

    // Get latest vitals
    const latestVitals = Array.isArray(allVitals) && allVitals.length > 0 ? allVitals[0] : null

    return NextResponse.json({
      success: true,
      data: latestVitals,
      debug: {
        patient: patient,
        totalVitals: Array.isArray(allVitals) ? allVitals.length : 0,
        allVitals: allVitals,
        vitalsByVisit: vitalsByVisit,
        latestVitals: latestVitals,
      },
    })
  } catch (error) {
    console.error("❌ Error in debug vitals:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        debug: { step: "database_query" },
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
