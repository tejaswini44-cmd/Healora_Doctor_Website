import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT || "3306"),
}

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const nurseId = params.id
    const connection = await mysql.createConnection(dbConfig)

    const [rows] = await connection.execute("SELECT profile_photo FROM nurses WHERE id = ?", [nurseId])

    await connection.end()

    if ((rows as any[]).length === 0) {
      return new NextResponse("Nurse not found", { status: 404 })
    }

    const nurse = (rows as any[])[0]
    if (!nurse.profile_photo) {
      return new NextResponse("No photo found", { status: 404 })
    }

    return new NextResponse(nurse.profile_photo, {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=31536000",
      },
    })
  } catch (error) {
    console.error("Error fetching nurse photo:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  }
}
