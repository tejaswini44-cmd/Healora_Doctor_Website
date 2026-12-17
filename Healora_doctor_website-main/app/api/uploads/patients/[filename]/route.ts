import { type NextRequest, NextResponse } from "next/server"
import path from "path"
import fs from "fs/promises"

export async function GET(request: NextRequest, { params }: { params: Promise<{ filename: string }> }) {
  try {
    const { filename } = await params
    const uploadDirectory = path.join(process.cwd(), "uploads", "patients")
    const filePath = path.join(uploadDirectory, filename)

    try {
      await fs.access(filePath) // Check if the file exists
    } catch (error) {
      return new NextResponse(JSON.stringify({ message: "File not found" }), {
        status: 404,
        headers: {
          "Content-Type": "application/json",
        },
      })
    }

    const fileBuffer = await fs.readFile(filePath)

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error) {
    console.error("Error processing request:", error)
    return new NextResponse(JSON.stringify({ message: "Internal server error" }), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
      },
    })
  }
}
