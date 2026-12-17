import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET() {
  let connection: any = null

  try {
    // Enhanced database configuration
    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "root",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
    }

    connection = await mysql.createConnection(dbConfig)
    console.log("Database connection established for debugging today's vitals")

    const today = new Date().toISOString().split("T")[0]
    console.log(`Today's date: ${today}`)

    // 1. Check all vitals in database
    const [allVitals] = await connection.execute("SELECT * FROM vitals ORDER BY recorded_at DESC")
    console.log("All vitals in database:", allVitals)

    // 2. Check all visits for patient PAT000001
    const [allVisits] = await connection.execute(`
      SELECT v.*, p.patient_code 
      FROM visits v 
      JOIN patients p ON v.patient_id = p.id 
      WHERE p.patient_code = 'PAT000001'
      ORDER BY v.created_at DESC
    `)
    console.log("All visits for PAT000001:", allVisits)

    // 3. Check today's visit specifically
    const [todaysVisit] = await connection.execute(
      `
      SELECT v.*, p.patient_code 
      FROM visits v 
      JOIN patients p ON v.patient_id = p.id 
      WHERE p.patient_code = 'PAT000001' 
      AND (DATE(v.visit_date) = ? OR DATE(v.created_at) = ?)
    `,
      [today, today],
    )
    console.log("Today's visit:", todaysVisit)

    // 4. Check vitals for today's visit
    let todaysVitals = null
    if (Array.isArray(todaysVisit) && todaysVisit.length > 0) {
      const visitId = (todaysVisit[0] as any).id
      console.log(`Checking vitals for visit ID: ${visitId}`)

      const [vitalsForVisit] = await connection.execute(
        "SELECT * FROM vitals WHERE visit_id = ? ORDER BY recorded_at DESC",
        [visitId],
      )
      console.log("Vitals for today's visit:", vitalsForVisit)
      todaysVitals = vitalsForVisit
    }

    // 5. Check vitals by patient and date
    const [vitalsByDate] = await connection.execute(
      `
      SELECT vit.*, v.visit_date, v.created_at as visit_created_at
      FROM vitals vit
      JOIN visits v ON vit.visit_id = v.id
      JOIN patients p ON v.patient_id = p.id
      WHERE p.patient_code = 'PAT000001'
      AND (DATE(v.visit_date) = ? OR DATE(v.created_at) = ?)
      ORDER BY vit.recorded_at DESC
    `,
      [today, today],
    )
    console.log("Vitals by date:", vitalsByDate)

    return NextResponse.json({
      success: true,
      debug: {
        today: today,
        allVitals: allVitals,
        allVisits: allVisits,
        todaysVisit: todaysVisit,
        todaysVitals: todaysVitals,
        vitalsByDate: vitalsByDate,
      },
      message: "Debug data retrieved successfully",
    })
  } catch (error) {
    console.error("Error in debug endpoint:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Failed to retrieve debug data",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
