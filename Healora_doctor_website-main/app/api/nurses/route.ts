import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"
import bcrypt from "bcryptjs"

const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT || "3306"),
}

export async function GET(request: NextRequest) {
  try {
    const connection = await mysql.createConnection(dbConfig)

    // First check if nurses table exists
    const [tables] = await connection.execute(
      `
      SELECT TABLE_NAME 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'nurses'
    `,
      [dbConfig.database],
    )

    if ((tables as any[]).length === 0) {
      // Create nurses table with password, experience, and address fields
      await connection.execute(`
        CREATE TABLE nurses (
          id INT AUTO_INCREMENT PRIMARY KEY,
          nurse_id VARCHAR(20) UNIQUE NOT NULL,
          name VARCHAR(255) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          phone VARCHAR(20),
          password VARCHAR(255) NOT NULL,
          experience TEXT,
          address TEXT,
          profile_photo LONGBLOB,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `)

      // Hash default password for sample data
      const defaultPassword = await bcrypt.hash("password123", 10)

      // Insert sample data with hashed passwords, experience, and address
      await connection.execute(
        `
        INSERT INTO nurses (nurse_id, name, email, phone, password, experience, address) VALUES
        ('NUR000001', 'Sarah Johnson', 'sarah.johnson@healora.com', '+1-555-0101', ?, '5 years in Emergency Care', '123 Main St, City, State 12345'),
        ('NUR000002', 'Michael Chen', 'michael.chen@healora.com', '+1-555-0102', ?, '8 years in ICU', '456 Oak Ave, City, State 12346'),
        ('NUR000003', 'Emily Rodriguez', 'emily.rodriguez@healora.com', '+1-555-0103', ?, '3 years in Pediatrics', '789 Pine Rd, City, State 12347'),
        ('NUR000004', 'David Thompson', 'david.thompson@healora.com', '+1-555-0104', ?, '6 years in Surgery', '321 Elm St, City, State 12348'),
        ('NUR000005', 'Lisa Wang', 'lisa.wang@healora.com', '+1-555-0105', ?, '4 years in Cardiology', '654 Maple Dr, City, State 12349')
      `,
        [defaultPassword, defaultPassword, defaultPassword, defaultPassword, defaultPassword],
      )
    }

    // Get all nurses with basic info (excluding password and BLOB data for list view)
    const [rows] = await connection.execute(`
      SELECT 
        id,
        nurse_id,
        name,
        email,
        phone,
        experience,
        address,
        created_at,
        CASE 
          WHEN profile_photo IS NOT NULL THEN 1 
          ELSE 0 
        END as has_photo
      FROM nurses 
      ORDER BY name ASC
    `)

    await connection.end()

    return NextResponse.json({
      success: true,
      data: rows,
    })
  } catch (error) {
    console.error("Error fetching nurses:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch nurses",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()

    const name = formData.get("name") as string
    const email = formData.get("email") as string
    const phone = formData.get("phone") as string
    const password = formData.get("password") as string
    const experience = formData.get("experience") as string
    const address = formData.get("address") as string
    const profilePhoto = formData.get("profilePhoto") as File | null

    if (!name || !email || !password) {
      return NextResponse.json({ success: false, error: "Name, email, and password are required" }, { status: 400 })
    }

    const connection = await mysql.createConnection(dbConfig)

    // Check if experience and address columns exist, if not add them
    const [columns] = await connection.execute(
      `
      SELECT COLUMN_NAME 
      FROM information_schema.COLUMNS 
      WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'nurses' AND COLUMN_NAME IN ('experience', 'address')
    `,
      [dbConfig.database],
    )

    if ((columns as any[]).length < 2) {
      await connection.execute(`
        ALTER TABLE nurses 
        ADD COLUMN IF NOT EXISTS experience TEXT,
        ADD COLUMN IF NOT EXISTS address TEXT
      `)
    }

    // Generate nurse ID
    const [countResult] = await connection.execute("SELECT COUNT(*) as count FROM nurses")
    const count = (countResult as any[])[0].count
    const nurseId = `NUR${String(count + 1).padStart(6, "0")}`

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10)

    let photoBuffer = null
    if (profilePhoto && profilePhoto.size > 0) {
      const bytes = await profilePhoto.arrayBuffer()
      photoBuffer = Buffer.from(bytes)
    }

    // Insert new nurse with password, experience, and address
    const [result] = await connection.execute(
      `
      INSERT INTO nurses (
        nurse_id, name, email, phone, password, experience, address, profile_photo, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
    `,
      [nurseId, name, email, phone, hashedPassword, experience || null, address || null, photoBuffer],
    )

    await connection.end()

    return NextResponse.json({
      success: true,
      data: {
        id: (result as any).insertId,
        nurse_id: nurseId,
        name,
        email,
        phone,
        experience,
        address,
        has_photo: photoBuffer ? 1 : 0,
      },
    })
  } catch (error) {
    console.error("Error creating nurse:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create nurse",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
