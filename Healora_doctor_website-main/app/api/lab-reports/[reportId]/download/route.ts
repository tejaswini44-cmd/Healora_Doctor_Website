import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306"),
}

export async function GET(request: NextRequest, { params }: { params: { reportId: string } }) {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)
    const { reportId } = await params

    // Get lab report from database
    const [rows] = await connection.execute(
      "SELECT report_name, report_data, report_type FROM lab_reports WHERE id = ?",
      [reportId],
    )

    const report = (rows as any[])[0]

    if (!report || !report.report_data) {
      return new NextResponse("Report not found", { status: 404 })
    }

    // Return the file with proper content type and filename
    return new NextResponse(report.report_data, {
      headers: {
        "Content-Type": report.report_type || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${report.report_name}"`,
        "Cache-Control": "private, max-age=0",
      },
    })
  } catch (error) {
    console.error("Error downloading lab report:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
