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

    // Check vitals table structure
    const [vitalsStructure] = await connection.execute(`DESCRIBE vitals`)

    // Check if there are any vitals records
    const [vitalsCount] = await connection.execute(`SELECT COUNT(*) as count FROM vitals`)

    // Get sample vitals data
    const [sampleVitals] = await connection.execute(`SELECT * FROM vitals LIMIT 5`)

    await connection.end()

    return NextResponse.json({
      success: true,
      vitalsStructure,
      vitalsCount: (vitalsCount as any[])[0]?.count || 0,
      sampleVitals,
    })
  } catch (error: any) {
    console.error("Error checking vitals schema:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  }
}
