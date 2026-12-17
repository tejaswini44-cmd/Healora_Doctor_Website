import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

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
    const formData = await request.formData()
    const file = formData.get("file") as File
    const patientId = formData.get("patientId") as string

    if (!file || !patientId) {
      return NextResponse.json({ success: false, error: "File and patient ID are required" }, { status: 400 })
    }

    // Validate file type
    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/gif",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ]

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: "Invalid file type. Only PDF, images, and documents are allowed." },
        { status: 400 },
      )
    }

    // Convert file to buffer for BLOB storage
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    // Save to database with BLOB storage
    connection = await mysql.createConnection(dbConfig)

    const insertQuery = `
      INSERT INTO lab_reports (patient_id, report_name, report_data, report_type)
      VALUES (?, ?, ?, ?)
    `

    const [result] = await connection.execute(insertQuery, [
      patientId,
      file.name, // Original filename
      buffer, // BLOB data
      file.type, // MIME type
    ])

    console.log("Lab report uploaded successfully:", {
      patientId,
      fileName: file.name,
      fileSize: buffer.length,
    })

    return NextResponse.json({
      success: true,
      message: "Lab report uploaded successfully",
      data: {
        id: (result as any).insertId,
        fileName: file.name,
        patientId: patientId,
        fileSize: buffer.length,
      },
    })
  } catch (error: any) {
    console.error("Error uploading lab report:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to upload lab report",
        details: error.message,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
