import { type NextRequest, NextResponse } from "next/server"
import { createMonitoredConnection } from "@/lib/db-monitor"

export async function GET(request: NextRequest, { params }: { params: Promise<{ prescriptionId: string }> }) {
  let connection: any = null

  try {
    const { prescriptionId } = await params
    console.log(`🔍 Fetching prescription image for ID: ${prescriptionId}`)

    connection = await createMonitoredConnection()
    console.log("✅ Database connection established for prescription image")

    // Fetch prescription image data
    const [prescriptions] = await connection.execute(
      `SELECT id, image_data, image_type, image_path, file_data, file_type, file_path, notes, created_at
       FROM prescriptions 
       WHERE id = ?`,
      [prescriptionId],
    )

    if (!Array.isArray(prescriptions) || prescriptions.length === 0) {
      console.log(`❌ Prescription not found: ${prescriptionId}`)
      return NextResponse.json(
        {
          success: false,
          message: "Prescription not found",
        },
        { status: 404 },
      )
    }

    const prescription = prescriptions[0] as any
    console.log(`✅ Found prescription with image data: ${!!prescription.image_data || !!prescription.file_data}`)

    // Check if we have image data
    const imageData = prescription.image_data || prescription.file_data
    const imageType = prescription.image_type || prescription.file_type || "image/jpeg"
    const imagePath = prescription.image_path || prescription.file_path

    if (imageData) {
      // Return the blob data directly
      const buffer = Buffer.from(imageData, "base64")

      return new NextResponse(buffer, {
        headers: {
          "Content-Type": imageType,
          "Content-Length": buffer.length.toString(),
          "Cache-Control": "public, max-age=31536000",
        },
      })
    } else if (imagePath) {
      // If we have a file path, redirect to the file
      return NextResponse.redirect(new URL(`/api/files/${imagePath.replace(/^\//, "")}`, request.url))
    } else {
      console.log(`❌ No image data found for prescription: ${prescriptionId}`)
      return NextResponse.json(
        {
          success: false,
          message: "No image data found for this prescription",
        },
        { status: 404 },
      )
    }
  } catch (error) {
    console.error("❌ Error fetching prescription image:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch prescription image",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
      console.log("🔌 Database connection closed")
    }
  }
}
