const mysql = require("mysql2/promise")
require("dotenv").config()

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT) || 3306,
}

async function testData() {
  let connection
  try {
    connection = await mysql.createConnection(dbConfig)
    console.log("✅ Connected to database")

    // Check patients
    const [patients] = await connection.execute("SELECT * FROM patients ORDER BY id")
    console.log(`\n📊 Found ${patients.length} patients:`)
    patients.forEach((patient) => {
      console.log(`  - ID: ${patient.id}, Patient ID: ${patient.patient_id}, Name: ${patient.name}`)
    })

    // Check visits
    const [visits] = await connection.execute(`
      SELECT v.*, p.name as patient_name, p.patient_id as patient_code
      FROM visits v 
      LEFT JOIN patients p ON v.patient_id = p.id 
      ORDER BY v.created_at DESC
    `)
    console.log(`\n🏥 Found ${visits.length} visits:`)
    visits.forEach((visit) => {
      console.log(
        `  - Visit ID: ${visit.id}, Patient: ${visit.patient_name} (${visit.patient_code}), Date: ${visit.created_at}`,
      )
    })

    // Check vitals
    const [vitals] = await connection.execute(`
      SELECT vt.*, p.name as patient_name, p.patient_id as patient_code
      FROM vitals vt 
      LEFT JOIN patients p ON vt.patient_id = p.id 
      ORDER BY vt.recorded_at DESC
    `)
    console.log(`\n💓 Found ${vitals.length} vitals records:`)
    vitals.forEach((vital) => {
      console.log(
        `  - Patient: ${vital.patient_name} (${vital.patient_code}), HR: ${vital.heart_rate}, BP: ${vital.blood_pressure}, Temp: ${vital.temperature}`,
      )
    })

    // Test specific patient PAT000001
    console.log(`\n🔍 Testing patient PAT000001:`)
    const [specificPatient] = await connection.execute("SELECT * FROM patients WHERE patient_id = ? OR id = ?", [
      "PAT000001",
      "PAT000001",
    ])
    if (specificPatient.length > 0) {
      console.log(`  ✅ Found patient: ${specificPatient[0].name}`)

      // Check visits for this patient
      const [patientVisits] = await connection.execute("SELECT * FROM visits WHERE patient_id = ?", [
        specificPatient[0].id,
      ])
      console.log(`  📋 Visits: ${patientVisits.length}`)

      // Check vitals for this patient
      const [patientVitals] = await connection.execute("SELECT * FROM vitals WHERE patient_id = ?", [
        specificPatient[0].id,
      ])
      console.log(`  💓 Vitals: ${patientVitals.length}`)
    } else {
      console.log(`  ❌ Patient PAT000001 not found`)
    }
  } catch (error) {
    console.error("❌ Error:", error.message)
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}

testData()
