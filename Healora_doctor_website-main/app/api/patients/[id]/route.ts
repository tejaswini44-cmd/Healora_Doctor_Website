import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

const BACKEND_URL = process.env.BACKEND_URL || "http://localhost:5000"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

export async function OPTIONS() {
  return new Response(null, { status: 200, headers: corsHeaders })
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  console.log("=== PATIENT BY ID API PROXY CALLED ===")

  try {
    const { id } = await params
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    // Try to forward the request to the backend server first
    try {
      const backendResponse = await fetch(`${BACKEND_URL}/api/patients/${id}`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (backendResponse.ok) {
        const data = await backendResponse.json()
        return NextResponse.json(data, { headers })
      }
    } catch (backendError) {
      console.log("Backend not available, using direct database connection")
    }

    // If backend is not available, connect directly to database
    const mysql = require("mysql2/promise")

    const dbConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    const connection = await mysql.createConnection(dbConfig)

    // Get patient from database using your current schema
    const [patients] = await connection.execute(
      `
      SELECT 
        id, patient_id, name, age, gender, phone, email,
        emergency_contact, address, profile_image, 
        last_visit, created_at, updated_at
      FROM patients
      WHERE patient_id = ? OR id = ?
      LIMIT 1
    `,
      [id, id],
    )

    await connection.end()

    if ((patients as any[]).length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Patient not found",
        },
        { status: 404, headers },
      )
    }

    const patient = (patients as any[])[0]

    // Format response to match expected structure
    const formattedPatient = {
      id: patient.patient_id || `PAT${String(patient.id).padStart(6, "0")}`,
      patient_id: patient.patient_id || `PAT${String(patient.id).padStart(6, "0")}`,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      phone: patient.phone,
      contact_number: patient.phone,
      email: patient.email,
      emergency_contact: patient.emergency_contact,
      address: patient.address,
      profile_image: patient.profile_image,
      last_visit_date: patient.last_visit,
      created_at: patient.created_at,
      updated_at: patient.updated_at,
    }

    return NextResponse.json(
      {
        success: true,
        data: formattedPatient,
        message: "Patient fetched successfully",
      },
      { headers },
    )
  } catch (error: any) {
    console.error("Error fetching patient:", error)

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch patient",
        error: error.message,
      },
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    )
  }
}
