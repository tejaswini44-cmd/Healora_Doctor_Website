import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"
import bcrypt from "bcryptjs"

const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
}

export async function POST(request: NextRequest) {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)

    // Check if default doctor already exists
    const [existing] = await connection.execute("SELECT id FROM doctors WHERE email = ?", ["admin@healora.com"])

    if ((existing as any[]).length > 0) {
      return NextResponse.json({
        success: true,
        message: "Default doctor already exists",
        credentials: {
          email: "admin@healora.com",
          password: "admin123",
        },
      })
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash("admin123", 10)

    // Insert default doctor into doctors table
    const [result] = await connection.execute(
      `INSERT INTO doctors (name, email, password, specialty) 
       VALUES (?, ?, ?, ?)`,
      ["Dr. Sarah Johnson", "admin@healora.com", hashedPassword, "General Medicine"],
    )

    return NextResponse.json({
      success: true,
      message: "Default doctor created successfully",
      credentials: {
        email: "admin@healora.com",
        password: "admin123",
      },
      doctorId: (result as any).insertId,
    })
  } catch (error: any) {
    console.error("Error creating default doctor:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create default doctor",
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
