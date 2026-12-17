import { NextResponse } from "next/server"

export async function GET() {
  try {
    const mysql = require("mysql2/promise")

    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)

    // Check lab_reports table structure
    const [labColumns] = await connection.execute(`DESCRIBE lab_reports`)

    // Check patients table structure
    const [patientColumns] = await connection.execute(`DESCRIBE patients`)

    // Check actual lab reports data
    const [labData] = await connection.execute(`SELECT * FROM lab_reports LIMIT 5`)

    await connection.end()

    return NextResponse.json({
      success: true,
      lab_reports_columns: labColumns,
      patients_columns: patientColumns,
      sample_lab_data: labData,
    })
  } catch (error: any) {
    console.error("Error checking database structure:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  }
}
