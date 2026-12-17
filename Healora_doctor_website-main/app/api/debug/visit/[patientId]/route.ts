import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function GET(request: NextRequest, { params }: { params: Promise<{ visitId: string }> }) {
  const connection: any = null

  try {
    const { visitId } = await params
    const vitals = await db.vital.findMany({
      where: {
        visitId: visitId,
      },
    })

    return NextResponse.json(vitals)
  } catch (error) {
    console.log("[VITALS_GET]", error)
    return new NextResponse("Internal error", { status: 500 })
  }
}
