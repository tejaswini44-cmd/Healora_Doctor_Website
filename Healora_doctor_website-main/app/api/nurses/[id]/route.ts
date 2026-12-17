import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT || "3306"),
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: nurseId } = await params
    const connection = await mysql.createConnection(dbConfig)

    const [rows] = await connection.execute(
      `
      SELECT 
        id,
        nurse_id,
        name,
        email,
        phone,
        department,
        shift,
        hire_date,
        status,
        created_at,
        updated_at,
        CASE 
          WHEN profile_photo IS NOT NULL THEN 1 
          ELSE 0 
        END as has_photo
      FROM nurses 
      WHERE id = ?
    `,
      [nurseId],
    )

    await connection.end()

    if ((rows as any[]).length === 0) {
      return NextResponse.json({ success: false, error: "Nurse not found" }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      data: (rows as any[])[0],
    })
  } catch (error) {
    console.error("Error fetching nurse:", error)
    return NextResponse.json({ success: false, error: "Failed to fetch nurse" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: nurseId } = await params
    const formData = await request.formData()

    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const department = formData.get("department") as string
    const shift = formData.get("shift") as string
    const status = formData.get("status") as string
    const profilePhoto = formData.get("profilePhoto") as File | null

    const connection = await mysql.createConnection(dbConfig)

    let updateQuery = `
      UPDATE nurses 
      SET name = ?, email = ?, phone = ?, department = ?, shift = ?, status = ?, updated_at = NOW()
    `
    const updateParams = [name, email, phone, department, shift, status]

    if (profilePhoto && profilePhoto.size > 0) {
      const bytes = await profilePhoto.arrayBuffer()
      const photoBuffer = Buffer.from(bytes)
      updateQuery += `, profile_photo = ?`
      updateParams.push(photoBuffer)
    }

    updateQuery += ` WHERE id = ?`
    updateParams.push(nurseId)

    await connection.execute(updateQuery, updateParams)
    await connection.end()

    return NextResponse.json({
      success: true,
      message: "Nurse updated successfully",
    })
  } catch (error) {
    console.error("Error updating nurse:", error)
    return NextResponse.json({ success: false, error: "Failed to update nurse" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: nurseId } = await params
    const connection = await mysql.createConnection(dbConfig)

    await connection.execute("DELETE FROM nurses WHERE id = ?", [nurseId])
    await connection.end()

    return NextResponse.json({
      success: true,
      message: "Nurse deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting nurse:", error)
    return NextResponse.json({ success: false, error: "Failed to delete nurse" }, { status: 500 })
  }
}
