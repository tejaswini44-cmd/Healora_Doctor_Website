const express = require("express")
const router = express.Router()
const mysql = require("mysql2/promise")

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT) || 3306,
}

// Get lab reports for a specific patient - Updated for VARCHAR patient_id
router.get("/patient/:patientId", async (req, res) => {
  let connection
  try {
    const { patientId } = req.params
    console.log(`Backend: Fetching lab reports for patient ${patientId}`)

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

    // Get lab reports for this patient
    const [labReports] = await connection.execute(
      `SELECT 
        id, patient_id, visit_id, report_name, report_type, uploaded_at
      FROM lab_reports 
      WHERE patient_id = ?
      ORDER BY uploaded_at DESC`,
      [targetPatientId],
    )

    res.status(200).json({
      success: true,
      data: labReports,
      count: labReports.length,
      message: "Lab reports fetched successfully",
    })
  } catch (error) {
    console.error("Error fetching lab reports:", error)
    res.status(500).json({ success: false, message: "Server error", error: error.message })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

module.exports = router
