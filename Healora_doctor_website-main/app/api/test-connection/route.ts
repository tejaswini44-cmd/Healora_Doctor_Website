import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
  user: process.env.DB_USER || process.env.MYSQL_USER || "root",
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "root",
  database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
}

export async function GET() {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)

    // Test basic connection
    await connection.ping()

    // Check if doctors table exists and has data
    const [tables] = await connection.execute("SHOW TABLES LIKE 'doctors'")
    const [doctorCount] = await connection.execute("SELECT COUNT(*) as count FROM doctors")

    return NextResponse.json({
      success: true,
      message: "Database connection successful",
      database: dbConfig.database,
      doctorsTableExists: (tables as any[]).length > 0,
      doctorCount: (doctorCount as any[])[0]?.count || 0,
    })
  } catch (error: any) {
    console.error("Database test error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Database connection failed",
        error: error.message,
        config: {
          host: dbConfig.host,
          database: dbConfig.database,
          port: dbConfig.port,
          user: dbConfig.user,
        },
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
