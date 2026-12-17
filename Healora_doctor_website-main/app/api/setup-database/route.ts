import { NextResponse } from "next/server"
import mysql from "mysql2/promise"
import bcrypt from "bcryptjs"

const dbConfig = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
  user: process.env.DB_USER || process.env.MYSQL_USER || "root",
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
  database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
}

export async function POST() {
  let connection: mysql.Connection | null = null

  try {
    // First connect without database to create it
    const connectionWithoutDB = await mysql.createConnection({
      host: dbConfig.host,
      user: dbConfig.user,
      password: dbConfig.password,
      port: dbConfig.port,
    })

    // Create database if it doesn't exist
    await connectionWithoutDB.execute(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``)
    await connectionWithoutDB.end()

    // Now connect to the database
    connection = await mysql.createConnection(dbConfig)

    // Create doctors table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS doctors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        specialty VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `)

    // Check if test doctor exists
    const [existingDoctors] = await connection.execute("SELECT COUNT(*) as count FROM doctors WHERE email = ?", [
      "doctor@example.com",
    ])

    if ((existingDoctors as any[])[0].count === 0) {
      // Create test doctor
      const hashedPassword = await bcrypt.hash("password123", 10)
      await connection.execute("INSERT INTO doctors (name, email, password, specialty) VALUES (?, ?, ?, ?)", [
        "Dr. Test Doctor",
        "doctor@example.com",
        hashedPassword,
        "General Medicine",
      ])
    }

    return NextResponse.json({
      success: true,
      message: "Database setup completed successfully",
      credentials: {
        email: "doctor@example.com",
        password: "password123",
      },
    })
  } catch (error: any) {
    console.error("Database setup error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Database setup failed",
        error: error.message,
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
