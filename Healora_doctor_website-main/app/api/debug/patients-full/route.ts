import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
}

export async function GET() {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)

    // First, let's see what tables exist
    const [tables] = await connection.execute("SHOW TABLES")
    console.log("Available tables:", tables)

    // Check patients table structure
    const [patientsStructure] = await connection.execute("DESCRIBE patients")
    console.log("Patients table structure:", patientsStructure)

    // Check visits table structure
    const [visitsStructure] = await connection.execute("DESCRIBE visits")
    console.log("Visits table structure:", visitsStructure)

    // Get all patients data
    const [patientsData] = await connection.execute("SELECT * FROM patients LIMIT 5")
    console.log("Patients data:", patientsData)

    // Get all visits data
    const [visitsData] = await connection.execute("SELECT * FROM visits LIMIT 5")
    console.log("Visits data:", visitsData)

    // Try the join query to see what we get
    const [joinedData] = await connection.execute(`
      SELECT 
        p.*,
        v.visit_date,
        v.symptoms as visit_symptoms,
        v.diagnosis,
        v.treatment_plan
      FROM patients p
      LEFT JOIN visits v ON p.patient_id = v.patient_id
      ORDER BY p.patient_id, v.visit_date DESC
      LIMIT 10
    `)
    console.log("Joined data:", joinedData)

    return NextResponse.json({
      success: true,
      debug: {
        tables,
        patientsStructure,
        visitsStructure,
        patientsData,
        visitsData,
        joinedData,
        dbConfig: {
          host: dbConfig.host,
          database: dbConfig.database,
          port: dbConfig.port,
        },
      },
    })
  } catch (error: any) {
    console.error("Debug error:", error)
    return NextResponse.json({
      success: false,
      error: error.message,
      code: error.code,
      errno: error.errno,
    })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
