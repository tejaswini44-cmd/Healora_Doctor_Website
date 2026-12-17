import { NextResponse } from "next/server"
import mysql from "mysql2/promise"
import bcrypt from "bcryptjs"

export async function GET() {
  try {
    // Try to connect and setup
    const connection = await mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "",
      port: 3306,
    })

    // Create database
    await connection.execute("CREATE DATABASE IF NOT EXISTS heal")
    await connection.execute("USE heal")

    // Create doctors table
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS doctors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        specialty VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `)

    // Create test doctor
    const hashedPassword = await bcrypt.hash("password123", 10)

    // Check if doctor exists first
    const [existing] = await connection.execute("SELECT id FROM doctors WHERE email = ?", ["doctor@example.com"])

    if ((existing as any[]).length === 0) {
      await connection.execute("INSERT INTO doctors (name, email, password, specialty) VALUES (?, ?, ?, ?)", [
        "Dr. Test Doctor",
        "doctor@example.com",
        hashedPassword,
        "General Medicine",
      ])
    }

    await connection.end()

    return NextResponse.json({
      success: true,
      message: "Database setup completed!",
      credentials: {
        email: "doctor@example.com",
        password: "password123",
      },
    })
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: "Setup failed",
        error: error.message,
      },
      { status: 500 },
    )
  }
}
