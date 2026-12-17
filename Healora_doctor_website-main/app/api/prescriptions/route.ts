import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  let connection
  try {
    const { searchParams } = new URL(request.url)
    const patientId = searchParams.get("patientId")
    const date = searchParams.get("date")

    console.log(`API: Fetching prescriptions for patient ${patientId}`, date ? `on date ${date}` : "")

    if (!patientId) {
      return NextResponse.json(
        {
          success: false,
          message: "Patient ID is required",
        },
        { status: 400 },
      )
    }

    // Connect to the database
    const mysql = require("mysql2/promise")

    // Enhanced database configuration with better error handling
    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
      connectTimeout: 60000,
    }

    console.log("Database config:", {
      host: dbConfig.host,
      user: dbConfig.user,
      database: dbConfig.database,
      port: dbConfig.port,
      hasPassword: !!dbConfig.password,
    })

    connection = await mysql.createConnection(dbConfig)

    console.log("Connected to database successfully")

    // Find patient numeric ID if needed
    let numericPatientId = patientId
    if (isNaN(Number(patientId))) {
      const [patientResult] = await connection.execute("SELECT id FROM patients WHERE patient_id = ?", [patientId])

      if (Array.isArray(patientResult) && patientResult.length > 0) {
        numericPatientId = patientResult[0].id
        console.log(`Found patient numeric ID: ${numericPatientId}`)
      } else {
        console.log(`Patient not found with patient_id: ${patientId}`)
        return NextResponse.json({
          success: true,
          message: "Patient not found",
          data: [],
        })
      }
    }

    // Build the query based on whether we have a date filter
    let query = `
      SELECT 
        p.id,
        p.visit_id,
        p.diagnosis,
        p.notes,
        p.created_at,
        v.created_at as visit_date
      FROM prescriptions p
      LEFT JOIN visits v ON p.visit_id = v.id
      WHERE p.visit_id IN (SELECT id FROM visits WHERE patient_id = ?)
    `
    const queryParams = [numericPatientId]

    if (date) {
      query += " AND DATE(v.created_at) = DATE(?)"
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

    // Fetch medications for each prescription from the medications table
    const prescriptionsWithMedications = []

    for (const prescription of prescriptions) {
      console.log(`Fetching medications for prescription ${prescription.id}`)

      // Fetch medications from medications table - check what columns actually exist
      let medications = []
      try {
        // First, let's check what columns exist in the medications table
        const [medicationResults] = await connection.execute(
          "SELECT * FROM medications WHERE prescription_id = ? ORDER BY id",
          [prescription.id],
        )

        if (Array.isArray(medicationResults) && medicationResults.length > 0) {
          medications = medicationResults.map((med) => {
            console.log(`Raw medication data:`, med)

            return {
              id: med.id,
              name: med.name || "",
              dosage: med.dosage || "",
              frequency: med.frequency || "",
              duration: med.duration || "",
              notes: med.notes || "",
              instructions: med.instructions || med.notes || "",
              created_at: med.created_at,
            }
          })
          console.log(`Processed ${medications.length} medications:`, medications)
        } else {
          console.log(`No medications found for prescription ${prescription.id}`)
        }
      } catch (medError) {
        console.error("Error fetching medications:", medError)
      }

      prescriptionsWithMedications.push({
        id: prescription.id,
        visit_id: prescription.visit_id,
        diagnosis: prescription.diagnosis,
        notes: prescription.notes,
        medications: medications,
        created_at: prescription.created_at,
        visit_date: prescription.visit_date,
        date: prescription.visit_date,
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
      try {
        await connection.end()
      } catch (closeError) {
        console.error("Error closing database connection:", closeError)
      }
    }
  }
}

export async function POST(request: NextRequest) {
  let connection
  try {
    const body = await request.json()
    console.log("Received prescription data:", body)

    const { patient_id, visit_date, diagnosis, notes, medications } = body

    if (!patient_id) {
      return NextResponse.json(
        {
          success: false,
          message: "Patient ID is required",
        },
        { status: 400 },
      )
    }

    if (!medications || !Array.isArray(medications) || medications.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "At least one medication is required",
        },
        { status: 400 },
      )
    }

    // Connect to the database
    const mysql = require("mysql2/promise")

    // Enhanced database configuration with multiple fallbacks
    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
      connectTimeout: 60000,
    }

    console.log("Database config:", {
      host: dbConfig.host,
      user: dbConfig.user,
      database: dbConfig.database,
      port: dbConfig.port,
      hasPassword: !!dbConfig.password,
    })

    try {
      connection = await mysql.createConnection(dbConfig)
      console.log("Connected to database successfully")
    } catch (connectionError) {
      console.error("Database connection failed:", connectionError)
      return NextResponse.json(
        {
          success: false,
          message: "Database connection failed",
          error: connectionError instanceof Error ? connectionError.message : "Unknown connection error",
        },
        { status: 500 },
      )
    }

    // Start transaction
    await connection.beginTransaction()

    try {
      // Find patient numeric ID if needed
      let numericPatientId = patient_id
      if (isNaN(Number(patient_id))) {
        const [patientResult] = await connection.execute("SELECT id FROM patients WHERE patient_id = ?", [patient_id])

        if (Array.isArray(patientResult) && patientResult.length > 0) {
          numericPatientId = patientResult[0].id
          console.log(`Found patient numeric ID: ${numericPatientId}`)
        } else {
          console.log(`Patient not found with patient_id: ${patient_id}`)
          return NextResponse.json(
            {
              success: false,
              message: "Patient not found",
            },
            { status: 404 },
          )
        }
      } else {
        // Verify numeric patient ID exists
        const [patientResult] = await connection.execute("SELECT id FROM patients WHERE id = ?", [patient_id])

        if (!Array.isArray(patientResult) || patientResult.length === 0) {
          console.log(`Patient not found with numeric ID: ${patient_id}`)
          return NextResponse.json(
            {
              success: false,
              message: "Patient not found",
            },
            { status: 404 },
          )
        }
        numericPatientId = patient_id
      }

      // Find or create visit
      let visitId
      const [existingVisits] = await connection.execute(
        "SELECT id FROM visits WHERE patient_id = ? AND DATE(visit_date) = DATE(?)",
        [patient_id, visit_date],
      )

      if (Array.isArray(existingVisits) && existingVisits.length > 0) {
        visitId = existingVisits[0].id
        console.log(`Found existing visit ID: ${visitId}`)
      } else {
        // Create new visit
        const [visitResult] = await connection.execute(
          "INSERT INTO visits (patient_id, doctor_id, visit_date, visit_time, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
          [patient_id, 1, visit_date, new Date().toTimeString().split(" ")[0], visit_date, visit_date],
        )
        visitId = visitResult.insertId
        console.log(`Created new visit ID: ${visitId}`)
      }

      // Insert prescription record
      const [prescriptionResult] = await connection.execute(
        "INSERT INTO prescriptions (visit_id, diagnosis, notes, created_at) VALUES (?, ?, ?, ?)",
        [visitId, diagnosis || "", notes || "", visit_date],
      )

      const prescriptionId = prescriptionResult.insertId
      console.log(`Created prescription ID: ${prescriptionId}`)

      // Check medications table structure first
      const [tableInfo] = await connection.execute(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'medications' AND TABLE_SCHEMA = ?",
        [dbConfig.database],
      )

      const availableColumns = tableInfo.map((col) => col.COLUMN_NAME)
      console.log("Available columns in medications table:", availableColumns)

      // Insert medications into medications table with only available fields
      if (medications && Array.isArray(medications) && medications.length > 0) {
        console.log(`Inserting ${medications.length} medications`)

        for (const medication of medications) {
          console.log(`Inserting medication:`, medication)

          // Build dynamic INSERT query based on available columns
          const columns = ["prescription_id"]
          const values = [prescriptionId]
          const placeholders = ["?"]

          // Add columns that exist in the table
          if (availableColumns.includes("name")) {
            columns.push("name")
            values.push(medication.name || "")
            placeholders.push("?")
          }

          if (availableColumns.includes("dosage")) {
            columns.push("dosage")
            values.push(medication.dosage || "")
            placeholders.push("?")
          }

          if (availableColumns.includes("frequency")) {
            columns.push("frequency")
            values.push(medication.frequency || "")
            placeholders.push("?")
          }

          if (availableColumns.includes("duration")) {
            columns.push("duration")
            values.push(medication.duration || "")
            placeholders.push("?")
          }

          if (availableColumns.includes("notes")) {
            columns.push("notes")
            values.push(medication.notes || "")
            placeholders.push("?")
          }

          if (availableColumns.includes("instructions")) {
            columns.push("instructions")
            values.push(medication.instructions || medication.notes || "")
            placeholders.push("?")
          }

          if (availableColumns.includes("created_at")) {
            columns.push("created_at")
            values.push(visit_date)
            placeholders.push("?")
          }

          const insertQuery = `INSERT INTO medications (${columns.join(", ")}) VALUES (${placeholders.join(", ")})`
          console.log("Executing medication insert:", insertQuery, values)

          await connection.execute(insertQuery, values)
          console.log(`Successfully inserted medication: ${medication.name}`)
        }
      }

      // Commit transaction
      await connection.commit()

      return NextResponse.json({
        success: true,
        message: "Prescription saved successfully",
        data: { prescriptionId },
      })
    } catch (transactionError) {
      // Rollback transaction on error
      await connection.rollback()
      throw transactionError
    }
  } catch (error) {
    console.error("Error saving prescription:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to save prescription",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      try {
        await connection.end()
      } catch (closeError) {
        console.error("Error closing database connection:", closeError)
      }
    }
  }
}
