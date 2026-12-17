import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET() {
  let connection: any = null

  try {
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "root",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
    })

    console.log("Checking lab_reports table structure...")

    // Check if lab_reports table exists
    const [tables] = await connection.execute(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lab_reports'
    `)

    if (!Array.isArray(tables) || tables.length === 0) {
      return NextResponse.json({
        success: false,
        message: "lab_reports table does not exist",
        tables: [],
        columns: [],
        sampleData: [],
      })
    }

    // Get table structure
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lab_reports'
      ORDER BY ORDINAL_POSITION
    `)

    // Get sample data
    const [sampleData] = await connection.execute(`
      SELECT * FROM lab_reports LIMIT 5
    `)

    // Get count
    const [countResult] = await connection.execute(`
      SELECT COUNT(*) as total_count FROM lab_reports
    `)

    return NextResponse.json({
      success: true,
      message: "Lab reports table structure retrieved",
      tableExists: true,
      columns: columns,
      sampleData: sampleData,
      totalRecords: countResult[0]?.total_count || 0,
    })
  } catch (error: any) {
    console.error("Error checking lab_reports schema:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to check lab_reports schema",
        details: error.message,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      try {
        await connection.end()
      } catch (closeError) {
        console.error("Error closing connection:", closeError)
      }
    }
  }
}
