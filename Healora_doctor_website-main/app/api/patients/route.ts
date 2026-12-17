import { type NextRequest, NextResponse } from "next/server"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  console.log("=== PATIENTS API PROXY CALLED ===")

  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    // Try backend first, then fallback to direct database
    try {
      const backendResponse = await fetch(`${BACKEND_URL}/api/patients`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      })

      if (backendResponse.ok) {
        const data = await backendResponse.json()
        return NextResponse.json(data, { headers })
      }
    } catch (backendError) {
      console.log("Backend not available, using direct database connection")
    }

    // Direct database connection
    const mysql = require("mysql2/promise")
    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)

    // Updated query to use both old and new column names for compatibility
    const [patients] = await connection.execute(`
SELECT 
  id,
  COALESCE(patient_id, CONCAT('PAT', LPAD(id, 6, '0'))) as patient_id,
  COALESCE(fullname, name) as name,
  COALESCE(fullname, name) as fullname,
  age,
  gender,
  phone,
  email,
  emergency_contact,
  address,
  profile_image,
  profile_image_type,
  id_proof_image,
  id_proof_image_type,
  last_visit,
  created_at,
  updated_at
FROM patients
ORDER BY created_at DESC
    `)

    await connection.end()

    const formattedPatients = (patients as any[]).map((patient) => ({
      id: patient.patient_id || `PAT${String(patient.id).padStart(6, "0")}`,
      patient_id: patient.patient_id || `PAT${String(patient.id).padStart(6, "0")}`,
      name: patient.name || patient.fullname,
      fullname: patient.fullname || patient.name,
      age: patient.age,
      gender: patient.gender,
      phone: patient.phone,
      contact_number: patient.phone,
      email: patient.email,
      emergency_contact: patient.emergency_contact,
      address: patient.address,
      profile_image: patient.profile_image,
      profile_image_type: patient.profile_image_type,
      id_proof_image: patient.id_proof_image,
      id_proof_image_type: patient.id_proof_image_type,
      last_visit_date: patient.last_visit,
      created_at: patient.created_at,
      updated_at: patient.updated_at,
    }))

    return NextResponse.json(
      {
        success: true,
        data: formattedPatients,
        meta: {
          total: formattedPatients.length,
          newToday: 0,
          timestamp: new Date().toISOString(),
        },
      },
      { headers },
    )
  } catch (error: any) {
    console.error("=== PATIENTS API PROXY ERROR ===", error)

    return NextResponse.json(
      {
        success: false,
        message: "Could not fetch patients. Please try again.",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }
}

export async function POST(request: NextRequest) {
  console.log("=== CREATE PATIENT API PROXY CALLED ===")

  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }
    const body = await request.json()

    // Try backend first
    try {
      const backendResponse = await fetch(`${BACKEND_URL}/api/patients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (backendResponse.ok) {
        const data = await backendResponse.json()
        return NextResponse.json(data, { headers })
      }
    } catch (backendError) {
      console.log("Backend not available, using direct database connection")
    }

    // Direct database connection for creating patient
    const mysql = require("mysql2/promise")
    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)

    // Generate patient ID
    const [maxId] = await connection.execute("SELECT MAX(id) as maxId FROM patients")
    const nextId = ((maxId as any[])[0].maxId || 0) + 1
    const patientId = `PAT${String(nextId).padStart(6, "0")}`

    // Insert using both old and new column names for compatibility
    const insertQuery = `
INSERT INTO patients (
  patient_id, 
  ${body.fullname ? "fullname," : ""} 
  ${body.name ? "name," : ""} 
  age, gender, phone, email, 
  emergency_contact, address, 
  created_at
) VALUES (?, ${body.fullname ? "?," : ""} ${body.name ? "?," : ""} ?, ?, ?, ?, ?, ?, NOW())
    `

    const values = [
      patientId,
      ...(body.fullname ? [body.fullname] : []),
      ...(body.name ? [body.name] : []),
      body.age,
      body.gender,
      body.phone,
      body.email,
      body.emergency_contact,
      body.address,
    ]

    await connection.execute(insertQuery, values)
    await connection.end()

    return NextResponse.json(
      {
        success: true,
        message: "Patient created successfully",
        data: { patient_id: patientId, ...body },
      },
      { headers },
    )
  } catch (error: any) {
    console.error("=== CREATE PATIENT API PROXY ERROR ===", error)

    return NextResponse.json(
      {
        success: false,
        message: "Could not create patient. Please try again.",
        error: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }
}
