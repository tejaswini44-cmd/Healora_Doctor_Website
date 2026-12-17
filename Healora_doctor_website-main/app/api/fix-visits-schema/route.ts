import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET() {
  let connection: any = null

  try {
    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
    }

    connection = await mysql.createConnection(dbConfig)

    // Check if visit_date column exists
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'visits' 
      AND COLUMN_NAME = 'visit_date'
    `)

    if (Array.isArray(columns) && columns.length === 0) {
      // Add visit_date column
      await connection.execute(`ALTER TABLE visits ADD COLUMN visit_date DATE`)

      // Update existing visits
      await connection.execute(`UPDATE visits SET visit_date = DATE(created_at)`)

      // Make it NOT NULL
      await connection.execute(`ALTER TABLE visits MODIFY COLUMN visit_date DATE NOT NULL`)

      console.log("Added visit_date column and populated data")
    }

    // Check current visits data
    const [visits] = await connection.execute(`
      SELECT id, patient_id, doctor_id, visit_date, created_at 
      FROM visits 
      ORDER BY visit_date DESC
    `)

    return NextResponse.json({
      success: true,
      message: "Visits schema fixed successfully",
      visits: visits,
    })
  } catch (error) {
    console.error("Error fixing visits schema:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fix visits schema",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
