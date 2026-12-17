import { type NextRequest, NextResponse } from "next/server"
import { readFile } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"

export async function GET(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  try {
    // Get the file path from the URL
    const { path } = await params
    const filePath = path.join("/")

    console.log("Requested file path:", filePath)

    // Construct the full file path - adjust this to match your file storage location
    // Try different possible locations
    const possiblePaths = [
      join(process.cwd(), filePath), // Root of project
      join(process.cwd(), "public", filePath), // Public folder
      join(process.cwd(), "uploads", filePath), // Uploads folder
      join(process.cwd(), filePath.replace("uploads/", "")), // Remove uploads prefix
    ]

    let fullPath = ""
    let fileExists = false

    // Check which path exists
    for (const path of possiblePaths) {
      console.log("Checking path:", path)
      if (existsSync(path)) {
        fullPath = path
        fileExists = true
        console.log("File found at:", path)
        break
      }
    }

    if (!fileExists) {
      console.log("File not found in any of these locations:", possiblePaths)
      return new NextResponse("File not found", { status: 404 })
    }

    // Read the file
    const fileBuffer = await readFile(fullPath)

    // Determine content type based on file extension
    const extension = filePath.split(".").pop()?.toLowerCase()
    let contentType = "application/octet-stream"

    switch (extension) {
      case "pdf":
        contentType = "application/pdf"
        break
      case "jpg":
      case "jpeg":
        contentType = "image/jpeg"
        break
      case "png":
        contentType = "image/png"
        break
      case "gif":
        contentType = "image/gif"
        break
    }

    console.log("Serving file:", fullPath, "Content-Type:", contentType)

    // Return the file with proper headers
    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${filePath.split("/").pop()}"`,
        "Cache-Control": "public, max-age=31536000",
      },
    })
  } catch (error) {
    console.error("Error serving file:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  }
}
