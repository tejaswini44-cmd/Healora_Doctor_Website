import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

// Database connection configuration for healora_d
const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
}

async function getConnection() {
  try {
    const connection = await mysql.createConnection(dbConfig)
    return connection
  } catch (error) {
    console.error("Database connection failed:", error)
    throw new Error("Database connection failed")
  }
}

export async function GET(request: NextRequest) {
  let connection: mysql.Connection | null = null

  try {
    connection = await getConnection()

    // Check patients table
    const [patients] = await connection.execute(`
      SELECT * FROM patients WHERE patient_id IN ('PAT123457', 'PAT123456') OR id IN (123457, 123456)
    `)

    // Check visits table
    const [visits] = await connection.execute(`
      SELECT * FROM visits WHERE patient_id IN ('PAT123457', 'PAT123456') OR patient_id IN ('123457', '123456')
    `)

    // Check the JOIN query we're using
    const [joinResult] = await connection.execute(`
      SELECT 
        p.*,
        COALESCE(p.patient_id, CONCAT('P', LPAD(p.id, 3, '0'))) as patient_id,
        DATE(p.created_at) as registration_date,
        latest_visit.visit_date as last_visit_date,
        latest_visit.symptoms as symptoms,
        latest_visit.diagnosis as diagnosis
      FROM patients p
      LEFT JOIN (
        SELECT 
          v1.patient_id,
          v1.visit_date,
          v1.symptoms,
          v1.diagnosis,
          v1.id as visit_id
        FROM visits v1
        INNER JOIN (
          SELECT 
            patient_id, 
            MAX(visit_date) as max_date
          FROM visits 
          GROUP BY patient_id
        ) v2 ON v1.patient_id = v2.patient_id AND v1.visit_date = v2.max_date
      ) latest_visit ON (latest_visit.patient_id = p.patient_id OR latest_visit.patient_id = p.id)
      WHERE p.patient_id IN ('PAT123457', 'PAT123456') OR p.id IN (123457, 123456)
      ORDER BY p.created_at DESC
    `)

    return NextResponse.json({
      success: true,
      debug: {
        patients: patients,
        visits: visits,
        joinResult: joinResult,
        message: "Debug data for patient ID matching",
      },
    })
  } catch (error) {
    console.error("Debug error:", error)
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
