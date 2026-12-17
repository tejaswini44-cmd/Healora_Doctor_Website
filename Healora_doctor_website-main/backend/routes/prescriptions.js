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

// Get all prescriptions
router.get("/", authenticateToken, async (req, res) => {
  try {
    const prescriptions = await query(`
      SELECT p.*, v.visit_date, pt.name as patient_name, d.name as doctor_name
      FROM prescriptions p
      JOIN visits v ON p.visit_id = v.id
      JOIN patients pt ON v.patient_id = pt.id
      LEFT JOIN doctors d ON p.doctor_id = d.id
      ORDER BY p.created_at DESC
    `)

    res.status(200).json({
      success: true,
      data: prescriptions,
    })
  } catch (error) {
    console.error("Error fetching prescriptions:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Get prescriptions for a specific patient - Updated for VARCHAR patient_id
router.get("/patient/:patientId", async (req, res) => {
  let connection
  try {
    const { patientId } = req.params
    const { date } = req.query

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
      // Instead of returning 404, create a dummy response for the frontend
      return res.status(200).json({
        success: true,
        data: [],
      })
    }

    let prescriptions

    if (date) {
      // If date is provided, get prescriptions for that specific date
      prescriptions = await connection.execute(
        `
        SELECT p.*, v.visit_date, d.name as doctor_name
        FROM prescriptions p
        JOIN visits v ON p.visit_id = v.id
        LEFT JOIN doctors d ON v.doctor_id = d.id
        WHERE v.patient_id = ? AND DATE(v.visit_date) = DATE(?)
        ORDER BY p.created_at DESC
        `,
        [targetPatientId, date],
      )
    } else {
      // Otherwise get all prescriptions for this patient
      prescriptions = await connection.execute(
        `
        SELECT p.*, v.visit_date, d.name as doctor_name
        FROM prescriptions p
        JOIN visits v ON p.visit_id = v.id
        LEFT JOIN doctors d ON v.doctor_id = d.id
        WHERE v.patient_id = ?
        ORDER BY p.created_at DESC
        `,
        [targetPatientId],
      )
    }

    // Get medications for each prescription
    for (const prescription of prescriptions[0]) {
      const [medications] = await connection.execute("SELECT * FROM medications WHERE prescription_id = ?", [
        prescription.id,
      ])
      prescription.medications = medications
    }

    res.status(200).json({
      success: true,
      data: prescriptions[0],
    })
  } catch (error) {
    console.error("Error fetching patient prescriptions:", error)
    res.status(500).json({ success: false, message: "Server error" })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Get a specific prescription
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    const [prescription] = await query(
      `
      SELECT p.*, v.visit_date, pt.name as patient_name, pt.patient_id as patient_code, d.name as doctor_name
      FROM prescriptions p
      JOIN visits v ON p.visit_id = v.id
      JOIN patients pt ON v.patient_id = pt.id
      LEFT JOIN doctors d ON p.doctor_id = d.id
      WHERE p.id = ?
    `,
      [id],
    )

    if (!prescription) {
      return res.status(404).json({ success: false, message: "Prescription not found" })
    }

    // Get medications for this prescription
    const medications = await query("SELECT * FROM medications WHERE prescription_id = ?", [prescription.id])

    res.status(200).json({
      success: true,
      data: {
        ...prescription,
        medications,
      },
    })
  } catch (error) {
    console.error("Error fetching prescription:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Create a new prescription - Updated for VARCHAR patient_id
router.post("/", async (req, res) => {
  let connection
  try {
    const { patient_id, visit_id, doctor_id, diagnosis, medications, visit_date, notes } = req.body

    console.log("Received prescription data:", {
      patient_id,
      visit_id,
      doctor_id,
      diagnosis,
      medications,
      visit_date,
      notes,
    })

    if (!patient_id && !visit_id) {
      return res.status(400).json({ success: false, message: "Patient ID or Visit ID is required" })
    }

    // Validate required fields
    if (!visit_date) {
      return res.status(400).json({ success: false, message: "Visit date is required" })
    }

    if (!medications || !Array.isArray(medications) || medications.length === 0) {
      return res.status(400).json({ success: false, message: "At least one medication is required" })
    }

    connection = await mysql.createConnection(dbConfig)

    // Find or create visit
    let visitId = visit_id
    let targetPatientId = patient_id

    if (!visitId && patient_id) {
      console.log("Looking up patient with ID:", patient_id)

      try {
        // Find patient by patient_id (VARCHAR) or numeric id
        if (!isNaN(patient_id)) {
          const [patient] = await connection.execute("SELECT patient_id FROM patients WHERE id = ?", [patient_id])
          if (patient && patient.length > 0) {
            targetPatientId = patient[0].patient_id
          }
        }

        // Verify patient exists
        const [patientCheck] = await connection.execute(
          "SELECT patient_id, fullname FROM patients WHERE patient_id = ?",
          [targetPatientId],
        )

        if (!patientCheck || patientCheck.length === 0) {
          return res.status(404).json({ success: false, message: "Patient not found" })
        }

        console.log("Found patient with patient_id:", targetPatientId)
      } catch (patientError) {
        console.error("Error finding patient:", patientError)
        return res.status(500).json({
          success: false,
          message: "Failed to find patient record",
          error: patientError.message,
        })
      }
    }

    if (!targetPatientId && !visitId) {
      return res.status(400).json({ success: false, message: "Could not determine patient ID" })
    }

    // Check if a visit already exists for this date
    console.log("Checking for existing visit for patient", targetPatientId, "on date", visit_date)
    const [existingVisit] = await connection.execute(
      "SELECT id FROM visits WHERE patient_id = ? AND DATE(visit_date) = DATE(?)",
      [targetPatientId, visit_date],
    )

    if (existingVisit.length > 0) {
      visitId = existingVisit[0].id
      console.log("Using existing visit:", visitId)
    } else {
      // Create a new visit
      try {
        console.log("Creating new visit for patient", targetPatientId, "on date", visit_date)
        const [visitResult] = await connection.execute(
          "INSERT INTO visits (patient_id, doctor_id, visit_date, visit_time, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())",
          [targetPatientId, doctor_id || 1, visit_date, new Date().toTimeString().split(" ")[0]],
        )
        visitId = visitResult.insertId
        console.log("Created new visit with ID:", visitId)
      } catch (visitError) {
        console.error("Error creating visit:", visitError)
        return res.status(500).json({
          success: false,
          message: "Failed to create visit record",
          error: visitError.message,
        })
      }
    }

    if (!visitId) {
      return res.status(400).json({ success: false, message: "Could not determine visit ID" })
    }

    // Create prescription
    const [prescriptionResult] = await connection.execute(
      "INSERT INTO prescriptions (visit_id, diagnosis, notes, created_at) VALUES (?, ?, ?, NOW())",
      [visitId, diagnosis || "", notes || ""],
    )

    const prescriptionId = prescriptionResult.insertId
    console.log("Created prescription:", prescriptionId)

    // Add medications
    if (medications && medications.length > 0) {
      for (const medication of medications) {
        await connection.execute(
          `INSERT INTO medications (
            prescription_id, name, dosage, frequency, duration, created_at
          ) VALUES (?, ?, ?, ?, ?, NOW())`,
          [
            prescriptionId,
            medication.name || "",
            medication.dosage || "",
            medication.frequency || "",
            medication.duration || "",
          ],
        )
      }
      console.log(`Added ${medications.length} medications to prescription`)
    }

    // Get the complete prescription with medications to return
    const [prescription] = await connection.execute("SELECT * FROM prescriptions WHERE id = ?", [prescriptionId])
    const [medicationsData] = await connection.execute("SELECT * FROM medications WHERE prescription_id = ?", [
      prescriptionId,
    ])

    res.status(201).json({
      success: true,
      message: "Prescription created successfully",
      data: {
        id: prescriptionId,
        visit_id: visitId,
        diagnosis,
        notes,
        medications: medicationsData,
      },
    })
  } catch (error) {
    console.error("Error creating prescription:", error)
    res.status(500).json({ success: false, message: "Server error", error: error.message })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Update a prescription
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params
    const { doctor_id, diagnosis, medications, notes } = req.body

    // Find prescription
    const [prescription] = await query("SELECT * FROM prescriptions WHERE id = ?", [id])

    if (!prescription) {
      return res.status(404).json({ success: false, message: "Prescription not found" })
    }

    // Find doctor ID if provided
    let doctorNumericId = prescription.doctor_id
    if (doctor_id) {
      if (isNaN(Number.parseInt(doctor_id))) {
        const [doctor] = await query("SELECT id FROM doctors WHERE doctor_id = ?", [doctor_id])
        if (doctor) {
          doctorNumericId = doctor.id
        }
      } else {
        doctorNumericId = doctor_id
      }
    }

    // Update prescription
    await query("UPDATE prescriptions SET doctor_id = ?, diagnosis = ?, notes = ?, updated_at = NOW() WHERE id = ?", [
      doctorNumericId,
      diagnosis || prescription.diagnosis,
      notes || prescription.notes,
      prescription.id,
    ])

    // Update medications if provided
    if (medications && medications.length > 0) {
      // Delete existing medications
      await query("DELETE FROM medications WHERE prescription_id = ?", [prescription.id])

      // Add new medications
      for (const medication of medications) {
        await query(
          `INSERT INTO medications (
            prescription_id, name, dosage, frequency, duration, notes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, NOW())`,
          [
            prescription.id,
            medication.name || "",
            medication.dosage || "",
            medication.frequency || "",
            medication.duration || "",
            medication.notes || "",
          ],
        )
      }
    }

    // Get updated prescription with medications
    const [updatedPrescription] = await query("SELECT * FROM prescriptions WHERE id = ?", [prescription.id])
    const medicationsData = await query("SELECT * FROM medications WHERE prescription_id = ?", [prescription.id])

    res.status(200).json({
      success: true,
      message: "Prescription updated successfully",
      data: {
        ...updatedPrescription,
        medications: medicationsData,
      },
    })
  } catch (error) {
    console.error("Error updating prescription:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Delete a prescription
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    // Find prescription
    const [prescription] = await query("SELECT * FROM prescriptions WHERE id = ?", [id])

    if (!prescription) {
      return res.status(404).json({ success: false, message: "Prescription not found" })
    }

    // Delete medications for this prescription
    await query("DELETE FROM medications WHERE prescription_id = ?", [prescription.id])

    // Remove prescription ID from visit
    await query("UPDATE visits SET prescription_id = NULL WHERE prescription_id = ?", [prescription.id])

    // Delete prescription
    await query("DELETE FROM prescriptions WHERE id = ?", [prescription.id])

    res.status(200).json({
      success: true,
      message: "Prescription deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting prescription:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

module.exports = router
