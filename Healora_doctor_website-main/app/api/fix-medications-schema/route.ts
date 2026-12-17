import { NextResponse } from "next/server"

export async function POST() {
  let connection
  try {
    const mysql = require("mysql2/promise")

    connection = await mysql.createConnection({
      host: process.env.MYSQL_HOST || "localhost",
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "root",
      database: process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
    })

    console.log("Connected to database successfully")

    // Get current table structure
    const [columns] = await connection.execute("SHOW COLUMNS FROM medications")
    const existingColumns = columns.map((col: any) => col.Field)
    console.log("Existing columns:", existingColumns)

    const updates = []

    // Add diagnosis column if it doesn't exist
    if (!existingColumns.includes("diagnosis")) {
      await connection.execute("ALTER TABLE medications ADD COLUMN diagnosis TEXT AFTER prescription_id")
      updates.push("Added diagnosis column")
    }

    // Add frequency column if it doesn't exist
    if (!existingColumns.includes("frequency")) {
      await connection.execute("ALTER TABLE medications ADD COLUMN frequency VARCHAR(100) AFTER dosage")
      updates.push("Added frequency column")
    }

    // Add duration column if it doesn't exist
    if (!existingColumns.includes("duration")) {
      await connection.execute("ALTER TABLE medications ADD COLUMN duration VARCHAR(100) AFTER frequency")
      updates.push("Added duration column")
    }

    // Add notes column if it doesn't exist
    if (!existingColumns.includes("notes")) {
      await connection.execute("ALTER TABLE medications ADD COLUMN notes TEXT")
      updates.push("Added notes column")
    }

    // Ensure name column is properly sized
    await connection.execute("ALTER TABLE medications MODIFY COLUMN name VARCHAR(255)")
    updates.push("Updated name column size")

    // Get final structure
    const [finalColumns] = await connection.execute("SHOW COLUMNS FROM medications")

    return NextResponse.json({
      success: true,
      message: "Database schema updated successfully",
      updates: updates,
      finalStructure: finalColumns,
    })
  } catch (error) {
    console.error("Error updating schema:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to update schema",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      try {
        await connection.end()
      } catch (closeError) {
        console.error("Error closing database connection:", closeError)
      }
    }
  }
}
