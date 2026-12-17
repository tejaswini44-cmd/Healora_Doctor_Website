const express = require("express")
const router = express.Router()
const { query } = require("../database/db")
const { authenticateToken } = require("../middleware/auth")
const mysql = require("mysql2/promise")

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT) || 3306,
}

// Middleware to optionally authenticate (for development)
const optionalAuth = (req, res, next) => {
  // Skip auth for development or if no token provided
  if (process.env.NODE_ENV === "development" || !req.headers.authorization) {
    console.log("Skipping authentication for development")
    return next()
  }
  return authenticateToken(req, res, next)
}

// Get all visits
router.get("/", optionalAuth, async (req, res) => {
  try {
    const visits = await query(`
      SELECT v.*, p.fullname as patient_name, d.name as doctor_name
      FROM visits v
      JOIN patients p ON v.patient_id = p.id
      LEFT JOIN doctors d ON v.doctor_id = d.id
      ORDER BY v.visit_date DESC
    `)

    res.status(200).json({
      success: true,
      data: visits,
    })
  } catch (error) {
    console.error("Error fetching visits:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Get visits for a specific patient - Updated for VARCHAR patient_id
router.get("/patient/:patientId", async (req, res) => {
  let connection
  try {
    const { patientId } = req.params
    connection = await mysql.createConnection(dbConfig)

    console.log(`Backend: Fetching visits for patient ${patientId}`)

    // Find patient by patient_id (VARCHAR) or numeric id
    let targetPatientId = patientId

    // If it's a numeric ID, find the corresponding patient_id
    if (!isNaN(patientId)) {
      const [patient] = await connection.execute("SELECT patient_id FROM patients WHERE id = ?", [patientId])
      if (patient && patient.length > 0) {
        targetPatientId = patient[0].patient_id
      }
    }

    // Verify patient exists
    const [patientCheck] = await connection.execute("SELECT patient_id, fullname FROM patients WHERE patient_id = ?", [
      targetPatientId,
    ])

    if (!patientCheck || patientCheck.length === 0) {
      return res.status(404).json({ success: false, message: "Patient not found" })
    }

    console.log(`Found patient with patient_id: ${targetPatientId}`)

    // Get all visits for this patient with vitals
    const [visits] = await connection.execute(
      `
      SELECT 
        v.id,
        v.patient_id,
        v.doctor_id,
        v.visit_date,
        v.visit_time,
        v.created_at,
        v.updated_at,
        d.name as doctor_name,
        vt.heart_rate,
        vt.blood_pressure,
        vt.temperature,
        vt.weight,
        vt.height,
        vt.symptoms,
        vt.recorded_by,
        vt.recorded_at
      FROM visits v
      LEFT JOIN doctors d ON v.doctor_id = d.id
      LEFT JOIN vitals vt ON v.id = vt.visit_id
      WHERE v.patient_id = ?
      ORDER BY v.visit_date DESC, v.visit_time DESC
    `,
      [targetPatientId],
    )

    console.log(`Found ${visits.length} visits for patient ${targetPatientId}`)

    // Format the visits data
    const formattedVisits = visits.map((visit) => ({
      id: visit.id,
      patient_id: visit.patient_id,
      doctor_id: visit.doctor_id,
      visit_date: visit.visit_date,
      visit_time: visit.visit_time,
      date: visit.visit_date, // alias for compatibility
      doctor_name: visit.doctor_name || "Unknown Doctor",
      diagnosis: "General Checkup", // default since your visits table doesn't have this field
      vitals:
        visit.heart_rate || visit.blood_pressure || visit.temperature || visit.weight || visit.height
          ? {
              heart_rate: visit.heart_rate ? `${visit.heart_rate} bpm` : null,
              blood_pressure: visit.blood_pressure || null,
              temperature: visit.temperature ? `${visit.temperature} °F` : null,
              weight: visit.weight ? `${visit.weight} kg` : null,
              height: visit.height ? `${visit.height} cm` : null,
            }
          : null,
      symptoms: visit.symptoms || null,
      recorded_by: visit.recorded_by || null,
      recorded_at: visit.recorded_at || null,
    }))

    res.status(200).json({
      success: true,
      data: formattedVisits,
    })
  } catch (error) {
    console.error("Error fetching patient visits:", error)
    res.status(500).json({ success: false, message: "Server error", error: error.message })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Get a visit by date - Updated for VARCHAR patient_id
router.get("/patient/:patientId/date/:date", async (req, res) => {
  let connection
  try {
    const { patientId, date } = req.params
    connection = await mysql.createConnection(dbConfig)

    // Find patient by patient_id (VARCHAR) or numeric id
    let targetPatientId = patientId

    // If it's a numeric ID, find the corresponding patient_id
    if (!isNaN(patientId)) {
      const [patient] = await connection.execute("SELECT patient_id FROM patients WHERE id = ?", [patientId])
      if (patient && patient.length > 0) {
        targetPatientId = patient[0].patient_id
      }
    }

    // Verify patient exists
    const [patientCheck] = await connection.execute("SELECT patient_id, fullname FROM patients WHERE patient_id = ?", [
      targetPatientId,
    ])

    if (!patientCheck || patientCheck.length === 0) {
      return res.status(404).json({ success: false, message: "Patient not found" })
    }

    console.log(`Looking for visits on date ${date} for patient ${targetPatientId}`)

    // Get visit for specified date with all related data
    const [visits] = await connection.execute(
      `
      SELECT 
        v.id,
        v.patient_id,
        v.doctor_id,
        v.visit_date,
        v.visit_time,
        v.created_at,
        v.updated_at,
        d.name as doctor_name,
        vt.heart_rate,
        vt.blood_pressure,
        vt.temperature,
        vt.weight,
        vt.height,
        vt.symptoms,
        vt.recorded_by,
        vt.recorded_at
      FROM visits v
      LEFT JOIN doctors d ON v.doctor_id = d.id
      LEFT JOIN vitals vt ON v.id = vt.visit_id
      WHERE v.patient_id = ? AND DATE(v.visit_date) = DATE(?)
      ORDER BY v.visit_date DESC, v.visit_time DESC
      LIMIT 1
    `,
      [targetPatientId, date],
    )

    if (!visits || visits.length === 0) {
      return res.status(404).json({ success: false, message: "Visit not found for this date" })
    }

    const visit = visits[0]

    // Get prescriptions for this visit
    const [prescriptions] = await connection.execute("SELECT * FROM prescriptions WHERE visit_id = ?", [visit.id])

    // Get medications for each prescription
    for (const prescription of prescriptions) {
      const [medications] = await connection.execute("SELECT * FROM medications WHERE prescription_id = ?", [
        prescription.id,
      ])
      prescription.medications = medications
    }

    // Get lab reports for this visit/date
    const [labReports] = await connection.execute(
      `SELECT * FROM lab_reports WHERE patient_id = ? AND (visit_id = ? OR DATE(uploaded_at) = DATE(?))`,
      [targetPatientId, visit.id, date],
    )

    // Format vitals
    const formattedVitals =
      visit.heart_rate || visit.blood_pressure || visit.temperature || visit.weight || visit.height
        ? {
            temperature: visit.temperature ? `${visit.temperature} °F` : null,
            heartRate: visit.heart_rate ? `${visit.heart_rate} bpm` : null,
            heart_rate: visit.heart_rate ? `${visit.heart_rate} bpm` : null,
            bloodPressure: visit.blood_pressure || null,
            blood_pressure: visit.blood_pressure || null,
            weight: visit.weight ? `${visit.weight} kg` : null,
            height: visit.height ? `${visit.height} cm` : null,
          }
        : null

    res.status(200).json({
      success: true,
      data: {
        id: visit.id,
        patient_id: visit.patient_id,
        patient_name: patientCheck[0].fullname,
        patient_code: visit.patient_id,
        visit_date: visit.visit_date,
        visit_time: visit.visit_time,
        doctor_name: visit.doctor_name || "Unknown Doctor",
        diagnosis: "General Checkup", // default
        treatment: "As prescribed", // default
        notes: "Visit completed", // default
        symptoms: visit.symptoms || "No symptoms recorded",
        vitals: formattedVitals,
        prescriptions,
        labReports,
        recorded_by: visit.recorded_by,
        recorded_at: visit.recorded_at,
      },
    })
  } catch (error) {
    console.error("Error fetching visit:", error)
    res.status(500).json({ success: false, message: "Server error", error: error.message })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Get a specific visit
router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const { id } = req.params

    const [visit] = await query(
      `
      SELECT v.*, p.fullname as patient_name, d.name as doctor_name
      FROM visits v
      JOIN patients p ON v.patient_id = p.id
      LEFT JOIN doctors d ON v.doctor_id = d.id
      WHERE v.id = ?
    `,
      [id],
    )

    if (!visit) {
      return res.status(404).json({ success: false, message: "Visit not found" })
    }

    // Get vitals for this visit
    const vitals = await query("SELECT * FROM vitals WHERE visit_id = ?", [visit.id])

    // Get prescriptions for this visit
    let prescriptions = []

    // If visit has a prescription_id, get that specific prescription
    if (visit.prescription_id) {
      const prescriptionResults = await query("SELECT * FROM prescriptions WHERE id = ?", [visit.prescription_id])
      prescriptions = prescriptionResults
    } else {
      // Otherwise, get all prescriptions for this visit
      prescriptions = await query("SELECT * FROM prescriptions WHERE visit_id = ?", [visit.id])
    }

    // Get medications for each prescription
    for (const prescription of prescriptions) {
      prescription.medications = await query("SELECT * FROM medications WHERE prescription_id = ?", [prescription.id])
    }

    res.status(200).json({
      success: true,
      data: {
        ...visit,
        vitals: vitals.length > 0 ? vitals[0] : null,
        prescriptions,
      },
    })
  } catch (error) {
    console.error("Error fetching visit:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Create a new visit - Updated for VARCHAR patient_id
router.post("/", async (req, res) => {
  let connection
  try {
    const { patient_id, visit_date, diagnosis, treatment, notes, symptoms, vitals } = req.body

    console.log("Received visit data:", { patient_id, visit_date, diagnosis, treatment, notes, symptoms, vitals })

    if (!patient_id) {
      return res.status(400).json({ success: false, message: "Patient ID is required" })
    }

    connection = await mysql.createConnection(dbConfig)

    // Find patient by patient_id (VARCHAR) or numeric id
    let targetPatientId = patient_id

    // If it's a numeric ID, find the corresponding patient_id
    if (!isNaN(patient_id)) {
      const [patient] = await connection.execute("SELECT patient_id FROM patients WHERE id = ?", [patient_id])
      if (patient && patient.length > 0) {
        targetPatientId = patient[0].patient_id
      }
    }

    // Verify patient exists
    const [patientCheck] = await connection.execute("SELECT patient_id, fullname FROM patients WHERE patient_id = ?", [
      targetPatientId,
    ])

    if (!patientCheck || patientCheck.length === 0) {
      return res.status(404).json({ success: false, message: "Patient not found" })
    }

    // Insert new visit
    const [result] = await connection.execute(
      `INSERT INTO visits (
        patient_id, doctor_id, visit_date, visit_time, created_at, updated_at
      ) VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [
        targetPatientId,
        1,
        visit_date || new Date().toISOString().split("T")[0],
        new Date().toTimeString().split(" ")[0],
      ], // default doctor_id = 1
    )

    const visitId = result.insertId
    console.log("Created new visit with ID:", visitId)

    // If vitals were provided, save them
    if (vitals) {
      try {
        // Extract numeric values from vitals
        const temperature = vitals.temperature
          ? Number.parseFloat(vitals.temperature.toString().replace(/[^\d.]/g, ""))
          : 98.6
        const heart_rate = vitals.heart_rate ? Number.parseInt(vitals.heart_rate.toString().replace(/[^\d]/g, "")) : 72
        const blood_pressure = vitals.blood_pressure || "120/80"
        const weight = vitals.weight ? Number.parseFloat(vitals.weight.toString().replace(/[^\d.]/g, "")) : 70.0
        const height = vitals.height ? Number.parseFloat(vitals.height.toString().replace(/[^\d.]/g, "")) : 170.0

        console.log("Processing vitals:", {
          visit_id: visitId,
          patient_id: targetPatientId,
          temperature,
          heart_rate,
          blood_pressure,
          weight,
          height,
          symptoms,
        })

        // Insert new vitals (all fields are required in your schema)
        await connection.execute(
          `INSERT INTO vitals (
            visit_id, patient_id, temperature, heart_rate, blood_pressure, weight, height, symptoms, recorded_by, recorded_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
          [
            visitId,
            targetPatientId,
            temperature,
            heart_rate,
            blood_pressure,
            weight,
            height,
            symptoms || "No symptoms",
            "System",
          ],
        )
        console.log("Created new vitals for visit ID:", visitId)
      } catch (vitalsError) {
        console.error("Error saving vitals:", vitalsError)
        // Continue with the response even if vitals saving fails
      }
    }

    res.status(201).json({
      success: true,
      message: "Visit created successfully",
      data: {
        id: visitId,
        patient_id: targetPatientId,
        visit_date: visit_date || new Date().toISOString().split("T")[0],
        diagnosis: diagnosis || "General Checkup",
        treatment: treatment || "As prescribed",
        notes: notes || "Visit completed",
        symptoms: symptoms || "No symptoms recorded",
      },
    })
  } catch (error) {
    console.error("Error creating visit:", error)
    res.status(500).json({ success: false, message: "Server error", error: error.message })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Update a visit
router.put("/:id", optionalAuth, async (req, res) => {
  try {
    const { id } = req.params
    const { doctor_id, visit_date, diagnosis, treatment, notes, symptoms, prescription_id } = req.body

    // Find visit
    const [visit] = await query("SELECT * FROM visits WHERE id = ?", [id])

    if (!visit) {
      return res.status(404).json({ success: false, message: "Visit not found" })
    }

    // Find doctor ID if provided
    let doctorId = visit.doctor_id
    if (doctor_id) {
      const [doctor] = await query("SELECT id FROM doctors WHERE id = ? OR doctor_id = ?", [doctor_id, doctor_id])
      if (doctor) {
        doctorId = doctor.id
      }
    }

    // Update visit
    await query(
      `UPDATE visits SET 
        doctor_id = ?, visit_date = ?, diagnosis = ?, treatment = ?, notes = ?, symptoms = ?, prescription_id = ?
      WHERE id = ?`,
      [
        doctorId,
        visit_date || visit.visit_date,
        diagnosis || visit.diagnosis,
        treatment || visit.treatment,
        notes || visit.notes,
        symptoms || visit.symptoms,
        prescription_id !== undefined ? prescription_id : visit.prescription_id,
        visit.id,
      ],
    )

    // Update patient's last visit date if this is the most recent visit
    if (visit_date) {
      const [latestVisit] = await query(
        "SELECT id, visit_date FROM visits WHERE patient_id = ? ORDER BY visit_date DESC LIMIT 1",
        [visit.patient_id],
      )

      if (latestVisit && latestVisit.id === Number(id)) {
        await query("UPDATE patients SET last_visit = ? WHERE id = ?", [visit_date, visit.patient_id])
      }
    }

    res.status(200).json({
      success: true,
      message: "Visit updated successfully",
    })
  } catch (error) {
    console.error("Error updating visit:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Delete a visit
router.delete("/:id", optionalAuth, async (req, res) => {
  try {
    const { id } = req.params

    // Find visit
    const [visit] = await query("SELECT * FROM visits WHERE id = ?", [id])

    if (!visit) {
      return res.status(404).json({ success: false, message: "Visit not found" })
    }

    // Delete vitals for this visit
    await query("DELETE FROM vitals WHERE visit_id = ?", [visit.id])

    // Get prescriptions for this visit
    const prescriptions = await query("SELECT id FROM prescriptions WHERE visit_id = ?", [visit.id])

    // Delete medications for each prescription
    for (const prescription of prescriptions) {
      await query("DELETE FROM medications WHERE prescription_id = ?", [prescription.id])
    }

    // Delete prescriptions for this visit
    await query("DELETE FROM prescriptions WHERE visit_id = ?", [visit.id])

    // Delete visit
    await query("DELETE FROM visits WHERE id = ?", [visit.id])

    // Update patient's last visit date
    const [latestVisit] = await query(
      "SELECT visit_date FROM visits WHERE patient_id = ? ORDER BY visit_date DESC LIMIT 1",
      [visit.patient_id],
    )

    if (latestVisit) {
      await query("UPDATE patients SET last_visit = ? WHERE id = ?", [latestVisit.visit_date, visit.patient_id])
    } else {
      await query("UPDATE patients SET last_visit = NULL WHERE id = ?", [visit.patient_id])
    }

    res.status(200).json({
      success: true,
      message: "Visit deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting visit:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

module.exports = router
