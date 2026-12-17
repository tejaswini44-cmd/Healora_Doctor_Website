import { type NextRequest, NextResponse } from "next/server"
import { createMonitoredConnection } from "@/lib/db-monitor"

export async function GET(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  let connection: any = null

  try {
    const { visitId } = await params
    console.log(`API: Fetching vitals for visit ${visitId}`)

    connection = await createMonitoredConnection()
    console.log("Database connection established for vitals")

    // Check if vitals table exists and what columns it has
    const [tableInfo] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'vitals'
    `)

    if (!Array.isArray(tableInfo) || tableInfo.length === 0) {
      console.log("Vitals table does not exist")
      return NextResponse.json({
        success: false,
        data: null,
        message: "No vitals table found",
      })
    }

    const columns = (tableInfo as any[]).map((col) => col.COLUMN_NAME)
    console.log("Available vital columns:", columns)

    // Build query based on available columns
    let query = "SELECT "
    const selectColumns = []

    if (columns.includes("id")) selectColumns.push("id")
    if (columns.includes("patient_id")) selectColumns.push("patient_id")
    if (columns.includes("visit_id")) selectColumns.push("visit_id")
    if (columns.includes("heart_rate")) selectColumns.push("heart_rate")
    if (columns.includes("blood_pressure")) selectColumns.push("blood_pressure")
    if (columns.includes("temperature")) selectColumns.push("temperature")
    if (columns.includes("weight")) selectColumns.push("weight")
    if (columns.includes("height")) selectColumns.push("height")
    if (columns.includes("symptoms")) selectColumns.push("symptoms")
    if (columns.includes("recorded_by")) selectColumns.push("recorded_by")
    if (columns.includes("recorded_at")) selectColumns.push("recorded_at")
    if (columns.includes("created_at")) selectColumns.push("created_at")

    query += selectColumns.join(", ") + " FROM vitals WHERE visit_id = ? ORDER BY created_at DESC LIMIT 1"

    const [vitals] = await connection.execute(query, [visitId])

    if (Array.isArray(vitals) && vitals.length > 0) {
      const vitalData = vitals[0] as any

      return NextResponse.json({
        success: true,
        data: {
          weight: vitalData.weight || null,
          height: vitalData.height || null,
          blood_pressure: vitalData.blood_pressure || null,
          temperature: vitalData.temperature || null,
          heart_rate: vitalData.heart_rate || null,
          symptoms: vitalData.symptoms || null,
          recorded_by: vitalData.recorded_by || null,
          recorded_at: vitalData.recorded_at || vitalData.created_at || null,
        },
        message: "Vitals fetched successfully",
      })
    } else {
      console.log("No vitals found for this visit")
      return NextResponse.json({
        success: false,
        data: null,
        message: "No vitals found for this visit",
      })
    }
  } catch (error) {
    console.error("Error fetching vitals:", error)
    return NextResponse.json(
      {
        success: false,
        data: null,
        message: "Failed to fetch vitals",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
      console.log("Database connection closed")
    }
  }
}
