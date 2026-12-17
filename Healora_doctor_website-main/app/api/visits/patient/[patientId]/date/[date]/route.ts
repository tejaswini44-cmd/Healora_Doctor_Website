import { type NextRequest, NextResponse } from "next/server"
import { getPool } from "@/lib/db"
import type { RowDataPacket } from "mysql2"

interface VisitDetails {
  id: string
  patient_id: string
  patient_name: string
  patient_code: string
  doctor_id: string
  doctor_name: string
  visit_date: string
  visit_time?: string
  notes?: string
  symptoms?: string
  vitals?: any
  labReports?: LabReport[]
  prescriptions?: Prescription[]
}

interface LabReport {
  id: string
  report_id?: string
  visit_id: string
  report_type: string
  report_date: string
  upload_date?: string
  created_at?: string
  report_name: string
  file_name?: string
  test_name?: string
  results_summary?: string
  file_data?: string
  file_path?: string
  file_type?: string
  status?: string
}

interface Prescription {
  id: string
  prescription_id?: string
  visit_id: string
  diagnosis?: string
  notes?: string
  created_at?: string
  medications?: any[]
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ patientId: string; date: string }> }) {
  const { patientId, date: visitDate } = await params

  if (!patientId || !visitDate) {
    return NextResponse.json(
      {
        success: false,
        message: "Patient ID and visit date are required",
      },
      { status: 400 },
    )
  }

  console.log(`[API Visit by Date] Fetching visit details for patient: ${patientId} on date: ${visitDate}`)

  const pool = getPool()
  let connection

  try {
    connection = await pool.getConnection()
    console.log("[API Visit by Date] Database connection established")

    // 1. First check if patient exists and get patient info using the correct columns
    const [patientRows] = await connection.execute<RowDataPacket[]>(
      `SELECT id, patient_id, fullname FROM patients WHERE id = ? OR patient_id = ?`,
      [patientId, patientId],
    )

    if (patientRows.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Patient not found",
        },
        { status: 404 },
      )
    }

    const patient = patientRows[0]
    const patientName = patient.fullname || "N/A"
    const patientCode = patient.patient_id || patientId
    const actualPatientId = patient.id // Get the actual numeric patient ID

    console.log("[API Visit by Date] Patient found:", { patientName, patientCode, actualPatientId })

    // 2. Fetch Visit Details for the specific date (only columns that exist in visits table)
    const [visitRows] = await connection.execute<RowDataPacket[]>(
      `SELECT v.id, v.patient_id, v.doctor_id, v.visit_date, v.visit_time, v.created_at
       FROM visits v
       WHERE (v.patient_id = ? OR v.patient_id = ?) 
       AND DATE(v.visit_date) = ?
       ORDER BY v.visit_date DESC, v.visit_time DESC
       LIMIT 1`,
      [patientId, actualPatientId, visitDate],
    )

    // If no visit found for this date, return patient info with message
    if (visitRows.length === 0) {
      console.log(`[API Visit by Date] No visit found for patient ${patientId} on ${visitDate}`)
      return NextResponse.json({
        success: true,
        data: {
          patient_id: patientId,
          patient_name: patientName,
          patient_code: patientCode,
          visit_date: visitDate,
          notes: "No visit recorded for this date",
          labReports: [],
          prescriptions: [],
        },
        message: "Patient found, but no visit recorded for this specific date",
      })
    }

    const visitData = visitRows[0]
    console.log("[API Visit by Date] Visit data fetched:", visitData)

    // 3. Fetch Doctor Name
    let doctorName = "N/A"
    if (visitData.doctor_id) {
      try {
        const [doctorRows] = await connection.execute<RowDataPacket[]>(`SELECT name FROM doctors WHERE id = ?`, [
          visitData.doctor_id,
        ])
        doctorName = doctorRows.length > 0 ? doctorRows[0].name : "N/A"
      } catch (doctorError: any) {
        console.log("[API Visit by Date] Could not fetch doctor name:", doctorError)
        doctorName = `Doctor ID: ${visitData.doctor_id}`
      }
    }
    console.log("[API Visit by Date] Doctor name fetched:", doctorName)

    // 4. Fetch Vitals for this visit (symptoms are in vitals table)
    let vitals = null
    let symptoms = null
    try {
      const [vitalRows] = await connection.execute<RowDataPacket[]>(
        `SELECT * FROM vitals WHERE visit_id = ? AND patient_id = ?
         ORDER BY recorded_at DESC
         LIMIT 1`,
        [visitData.id, patientId],
      )
      if (vitalRows.length > 0) {
        vitals = vitalRows[0]
        symptoms = vitals.symptoms // symptoms are stored in vitals table
      }
    } catch (vitalError) {
      console.log("[API Visit by Date] Error fetching vitals:", vitalError)
    }

    // 5. Fetch Lab Reports for this date
    let labReports: LabReport[] = []
    try {
      const [labReportRows] = await connection.execute<RowDataPacket[]>(
        `SELECT 
          lr.id,
          lr.visit_id,
          lr.patient_id,
          lr.report_type,
          lr.report_name,
          lr.uploaded_at,
          LENGTH(lr.report_data) as data_size
         FROM lab_reports lr
         WHERE (lr.visit_id = ? OR lr.patient_id = ?) 
         AND DATE(lr.uploaded_at) = ?
         ORDER BY lr.uploaded_at DESC`,
        [visitData.id, patientId, visitDate],
      )

      labReports = labReportRows.map((lr) => ({
        id: lr.id.toString(),
        report_id: lr.id.toString(),
        visit_id: lr.visit_id?.toString() || "",
        report_type: lr.report_type || "",
        report_name: lr.report_name || "Lab Report",
        report_date: lr.uploaded_at,
        upload_date: lr.uploaded_at,
        created_at: lr.uploaded_at,
        status: "Available",
        data_size: lr.data_size,
      }))
    } catch (labError) {
      console.log("[API Visit by Date] Error fetching lab reports:", labError)
    }

    console.log("[API Visit by Date] Lab reports fetched:", labReports.length)

    // 6. Fetch Prescriptions for this visit with medications
    const prescriptions: Prescription[] = []
    try {
      const [prescriptionRows] = await connection.execute<RowDataPacket[]>(
        `SELECT 
          p.id,
          p.visit_id,
          p.diagnosis,
          p.notes,
          p.created_at
         FROM prescriptions p
         WHERE p.visit_id = ?
         ORDER BY p.created_at DESC`,
        [visitData.id],
      )

      // For each prescription, fetch its medications
      for (const prescription of prescriptionRows) {
        const [medicationRows] = await connection.execute<RowDataPacket[]>(
          `SELECT 
            m.id,
            m.name,
            m.dosage,
            m.frequency,
            m.duration,
            m.created_at
           FROM medications m
           WHERE m.prescription_id = ?
           ORDER BY m.created_at`,
          [prescription.id],
        )

        prescriptions.push({
          id: prescription.id.toString(),
          prescription_id: prescription.id.toString(),
          visit_id: prescription.visit_id?.toString() || "",
          diagnosis: prescription.diagnosis,
          notes: prescription.notes,
          created_at: prescription.created_at,
          medications: medicationRows.map((med) => ({
            id: med.id,
            name: med.name,
            medication_name: med.name,
            dosage: med.dosage,
            frequency: med.frequency,
            duration: med.duration,
            created_at: med.created_at,
          })),
        })
      }
    } catch (prescError) {
      console.log("[API Visit by Date] Error fetching prescriptions:", prescError)
    }

    console.log("[API Visit by Date] Prescriptions fetched:", prescriptions.length)

    const responsePayload: VisitDetails = {
      id: visitData.id.toString(),
      patient_id: visitData.patient_id,
      patient_name: patientName,
      patient_code: patientCode,
      doctor_id: visitData.doctor_id,
      doctor_name: doctorName,
      visit_date: visitData.visit_date,
      visit_time: visitData.visit_time,
      notes: prescriptions.length > 0 ? prescriptions[0].notes : null, // Use prescription notes as visit notes
      symptoms: symptoms,
      vitals: vitals,
      labReports: labReports,
      prescriptions: prescriptions,
    }

    console.log("[API Visit by Date] Successfully compiled visit details")
    return NextResponse.json({
      success: true,
      data: responsePayload,
    })
  } catch (error: any) {
    console.error("[API Visit by Date] Full error object:", {
      stack: error.stack,
      message: error.message,
      code: error.code,
      errno: error.errno,
      sql: error.sql,
      sqlState: error.sqlState,
      sqlMessage: error.sqlMessage,
    })
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch visit details",
        details: error.message,
        code: error.code,
        sqlMessage: error.sqlMessage,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      connection.release()
      console.log("[API Visit by Date] Database connection closed")
    }
  }
}
