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

    // Check what tables exist
    const [tables] = await connection.execute("SHOW TABLES")
    console.log("Existing tables:", tables)

    // Check patients table structure
    try {
      const [patientsColumns] = await connection.execute("DESCRIBE patients")
      console.log("Patients table columns:", patientsColumns)
    } catch (error) {
      console.log("Patients table doesn't exist")
    }

    // Check vitals table structure
    try {
      const [vitalsColumns] = await connection.execute("DESCRIBE vitals")
      console.log("Vitals table columns:", vitalsColumns)
    } catch (error) {
      console.log("Vitals table doesn't exist")
    }

    // Check visits table structure
    try {
      const [visitsColumns] = await connection.execute("DESCRIBE visits")
      console.log("Visits table columns:", visitsColumns)
    } catch (error) {
      console.log("Visits table doesn't exist")
    }

    // Check doctors table structure
    try {
      const [doctorsColumns] = await connection.execute("DESCRIBE doctors")
      console.log("Doctors table columns:", doctorsColumns)
    } catch (error) {
      console.log("Doctors table doesn't exist")
    }

    return NextResponse.json({
      success: true,
      tables: tables,
      message: "Check console for detailed schema information",
    })
  } catch (error: any) {
    console.error("Schema check error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to check schema",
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
