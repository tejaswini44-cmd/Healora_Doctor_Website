import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders })
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  console.log("=== PATIENT PHOTO API CALLED ===")

  try {
    const { id } = await params
    console.log(`Fetching photo for patient: ${id}`)

    // Connect to database
    const mysql = require("mysql2/promise")

    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    console.log("Database config:", {
      host: dbConfig.host,
      user: dbConfig.user,
      database: dbConfig.database,
      port: dbConfig.port,
      hasPassword: !!dbConfig.password,
    })

    const connection = await mysql.createConnection(dbConfig)
    console.log("DB Connection successful")

    // Query to get the profile photo blob data - using new schema
    const [rows] = await connection.execute(
      `SELECT 
        profile_image, 
        profile_image_type
       FROM patients 
       WHERE patient_id = ? OR id = ?`,
      [id, id],
    )

    await connection.end()

    if ((rows as any[]).length === 0) {
      console.log("Patient not found")
      return NextResponse.json({ success: false, message: "Patient not found" }, { status: 404, headers: corsHeaders })
    }

    const patient = (rows as any[])[0]
    console.log("Patient data found:", {
      hasProfileImage: !!patient.profile_image,
      profileImageType: patient.profile_image_type,
      imageSize: patient.profile_image ? patient.profile_image.length : 0,
    })

    const imageData = patient.profile_image
    const contentType = patient.profile_image_type || "image/jpeg"

    if (!imageData) {
      console.log("No profile image found")
      // Return a default placeholder image response
      return NextResponse.redirect(new URL("/placeholder.svg?height=200&width=200&text=No+Image", request.url))
    }

    // Convert BLOB data to buffer
    let imageBuffer: Buffer

    if (Buffer.isBuffer(imageData)) {
      imageBuffer = imageData
    } else if (typeof imageData === "string") {
      // If it's a base64 string, decode it
      imageBuffer = Buffer.from(imageData, "base64")
    } else {
      // If it's a Uint8Array or similar, convert to Buffer
      imageBuffer = Buffer.from(imageData)
    }

    console.log(`Returning image: ${imageBuffer.length} bytes, type: ${contentType}`)

    // Return the image with proper headers
    return new Response(imageBuffer, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": contentType,
        "Content-Length": imageBuffer.length.toString(),
        "Cache-Control": "public, max-age=3600", // Cache for 1 hour
        "Accept-Ranges": "bytes",
      },
    })
  } catch (error: any) {
    console.error("Error fetching patient photo:", error)

    // Return placeholder image on error
    return NextResponse.redirect(new URL("/placeholder.svg?height=200&width=200&text=Error+Loading", request.url))
  }
}
