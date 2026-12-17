import { type NextRequest, NextResponse } from "next/server"
import { createMonitoredConnection } from "@/lib/db-monitor"

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string }> }) {
  let connection: any = null

  try {
    const { patientId } = await params
    const { searchParams } = new URL(request.url)
    const date = searchParams.get("date")

    console.log(`API: Fetching prescriptions for patient ${patientId}`, date ? `on date ${date}` : "")

    connection = await createMonitoredConnection()
    console.log("Database connection established for prescriptions")

    // Check if prescriptions table exists
    const [tableInfo] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'prescriptions'
    `)

    if (!Array.isArray(tableInfo) || tableInfo.length === 0) {
      console.log("Prescriptions table does not exist")
      return NextResponse.json({
        success: true,
        data: [],
        message: "No prescriptions table found",
      })
    }

    const columns = (tableInfo as any[]).map((col) => col.COLUMN_NAME)
    console.log("Available prescription columns:", columns)

    // Find patient numeric ID if needed
    let patientNumericId = patientId
    if (isNaN(Number(patientId))) {
      const [patientResult] = await connection.execute("SELECT id FROM patients WHERE patient_id = ?", [patientId])

      if (Array.isArray(patientResult) && patientResult.length > 0) {
        patientNumericId = (patientResult[0] as any).id
        console.log(`Found patient numeric ID: ${patientNumericId}`)
      } else {
        console.log(`Patient not found with patient_id: ${patientId}`)
        return NextResponse.json({
          success: true,
          message: "Patient not found",
          data: [],
        })
      }
    }

    // Build the query based on available columns
    let query = "SELECT "
    const selectColumns = []

    if (columns.includes("id")) selectColumns.push("p.id")
    if (columns.includes("visit_id")) selectColumns.push("p.visit_id")
    if (columns.includes("patient_id")) selectColumns.push("p.patient_id")
    if (columns.includes("diagnosis")) selectColumns.push("p.diagnosis")
    if (columns.includes("notes")) selectColumns.push("p.notes")
    if (columns.includes("created_at")) selectColumns.push("p.created_at")

    query += selectColumns.join(", ")

    // Check if visits table exists for join
    const [visitsTableInfo] = await connection.execute(`
      SELECT COUNT(*) as count
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'visits'
    `)

    if (Array.isArray(visitsTableInfo) && (visitsTableInfo[0] as any).count > 0) {
      query += ", v.visit_date FROM prescriptions p LEFT JOIN visits v ON p.visit_id = v.id"
    } else {
      query += " FROM prescriptions p"
    }

    query += " WHERE p.patient_id = ?"
    const queryParams = [patientNumericId]

    if (date && query.includes("v.visit_date")) {
      query += " AND DATE(v.visit_date) = DATE(?)"
      queryParams.push(date)
    }

    query += " ORDER BY p.created_at DESC"

    console.log("Executing prescriptions query:", query, queryParams)
    const [prescriptions] = await connection.execute(query, queryParams)

    if (!Array.isArray(prescriptions) || prescriptions.length === 0) {
      console.log("No prescriptions found")
      return NextResponse.json({
        success: true,
        message: "No prescriptions found",
        data: [],
      })
    }

    console.log(`Found ${prescriptions.length} prescriptions`)

    // Fetch medications for each prescription
    const prescriptionsWithMedications = []

    for (const prescription of prescriptions) {
      console.log(`Fetching medications for prescription ${(prescription as any).id}`)

      let medications = []
      try {
        const [medicationResults] = await connection.execute(
          "SELECT id, name, dosage, frequency, duration, created_at FROM medications WHERE prescription_id = ? ORDER BY id",
          [(prescription as any).id],
        )

        if (Array.isArray(medicationResults) && medicationResults.length > 0) {
          medications = medicationResults.map((med: any) => ({
            id: med.id,
            name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            duration: med.duration,
            created_at: med.created_at,
          }))
          console.log(`Found ${medications.length} medications`)
        }
      } catch (medError) {
        console.error("Error fetching medications:", medError)
      }

      prescriptionsWithMedications.push({
        ...(prescription as any),
        medications: medications,
        date: (prescription as any).visit_date || (prescription as any).created_at,
      })
    }

    console.log(`Returning ${prescriptionsWithMedications.length} prescriptions with medications`)

    return NextResponse.json({
      success: true,
      data: prescriptionsWithMedications,
    })
  } catch (error) {
    console.error("Error fetching prescriptions:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch prescriptions",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
