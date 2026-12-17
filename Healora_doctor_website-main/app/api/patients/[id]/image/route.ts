import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)
    const { id } = await params

    // Get patient image from database
    const [rows] = await connection.execute("SELECT profile_image, profile_image_type FROM patients WHERE id = ?", [id])

    const patient = (rows as any[])[0]

    if (!patient || !patient.profile_image) {
      return new NextResponse("Image not found", { status: 404 })
    }

    // Return the image with proper content type
    return new NextResponse(patient.profile_image, {
      headers: {
        "Content-Type": patient.profile_image_type || "image/jpeg",
        "Cache-Control": "public, max-age=31536000",
      },
    })
  } catch (error) {
    console.error("Error fetching patient image:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
