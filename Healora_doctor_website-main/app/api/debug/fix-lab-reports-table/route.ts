import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function POST() {
  let connection: any = null

  try {
    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
    })

    console.log("Fixing lab_reports table structure...")

    // First, check current structure
    const [currentColumns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lab_reports'
    `)

    const columnNames = currentColumns.map((col: any) => col.COLUMN_NAME)
    console.log("Current columns:", columnNames)

    const alterations = []

    // Add missing columns if they don't exist
    if (!columnNames.includes("report_name")) {
      await connection.execute(`
        ALTER TABLE lab_reports 
        ADD COLUMN report_name VARCHAR(255) NOT NULL DEFAULT 'Lab Report'
      `)
      alterations.push("Added report_name column")
    }

    if (!columnNames.includes("file_path")) {
      await connection.execute(`
        ALTER TABLE lab_reports 
        ADD COLUMN file_path VARCHAR(300) NULL
      `)
      alterations.push("Added file_path column")
    }

    if (!columnNames.includes("uploaded_at")) {
      await connection.execute(`
        ALTER TABLE lab_reports 
        ADD COLUMN uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      `)
      alterations.push("Added uploaded_at column")
    }

    // If we have old column names, we might need to rename them
    if (columnNames.includes("file_name") && !columnNames.includes("report_name")) {
      await connection.execute(`
        ALTER TABLE lab_reports 
        CHANGE COLUMN file_name report_name VARCHAR(255) NOT NULL
      `)
      alterations.push("Renamed file_name to report_name")
    }

    if (columnNames.includes("file_data") && !columnNames.includes("report_data")) {
      await connection.execute(`
        ALTER TABLE lab_reports 
        CHANGE COLUMN file_data report_data MEDIUMBLOB
      `)
      alterations.push("Renamed file_data to report_data")
    }

    if (columnNames.includes("file_type") && !columnNames.includes("report_type")) {
      await connection.execute(`
        ALTER TABLE lab_reports 
        CHANGE COLUMN file_type report_type VARCHAR(50)
      `)
      alterations.push("Renamed file_type to report_type")
    }

    // Add some sample data if table is empty
    const [countResult] = await connection.execute(`
      SELECT COUNT(*) as count FROM lab_reports
    `)

    if (countResult[0]?.count === 0) {
      await connection.execute(`
        INSERT INTO lab_reports (patient_id, report_name, report_type, uploaded_at) VALUES
        (1, 'Blood Test Results', 'application/pdf', '2025-05-20'),
        (1, 'X-Ray Report', 'application/pdf', '2025-05-22'),
        (2, 'Urine Analysis', 'application/pdf', '2025-05-21')
      `)
      alterations.push("Added sample lab reports data")
    }

    // Get updated structure
    const [updatedColumns] = await connection.execute(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, COLUMN_DEFAULT
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lab_reports'
      ORDER BY ORDINAL_POSITION
    `)

    return NextResponse.json({
      success: true,
      message: "Lab reports table structure fixed",
      alterations: alterations,
      updatedColumns: updatedColumns,
    })
  } catch (error: any) {
    console.error("Error fixing lab_reports table:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fix lab_reports table",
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
