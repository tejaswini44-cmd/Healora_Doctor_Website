
import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"
import bcrypt from "bcryptjs"

const dbConfig = {
  host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
  user: process.env.DB_USER || process.env.MYSQL_USER || "root",
  password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "root",
  database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
}

export async function POST(request: NextRequest) {
  let connection: mysql.Connection | null = null

  try {
    connection = await mysql.createConnection(dbConfig)
    console.log("Database connection established with new environment variables")

    // Drop existing tables to recreate with correct schema
    const dropTables = [
      "DROP TABLE IF EXISTS medications",
      "DROP TABLE IF EXISTS prescriptions",
      "DROP TABLE IF EXISTS vitals",
      "DROP TABLE IF EXISTS lab_reports",
      "DROP TABLE IF EXISTS visits",
      "DROP TABLE IF EXISTS nurses",
      "DROP TABLE IF EXISTS patients",
      "DROP TABLE IF EXISTS doctors",
      "DROP TABLE IF EXISTS users", // Remove old users table
    ]

    for (const dropQuery of dropTables) {
      try {
        await connection.execute(dropQuery)
      } catch (error) {
        console.log(`Table drop ignored: ${error}`)
      }
    }

    // Create all tables with your exact schema
    const tables = [
      `CREATE TABLE doctors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        specialty VARCHAR(255),
        doctor_image MEDIUMBLOB,
        doctor_image_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email)
      )`,

      `CREATE TABLE patients (
        id INT AUTO_INCREMENT PRIMARY KEY,
        fullname VARCHAR(100) NOT NULL,
        age INT,
        gender ENUM('Male', 'Female', 'Other'),
        phone VARCHAR(20),
        email VARCHAR(100),
        blood_group VARCHAR(10),
        emergency_contact TEXT,
        address TEXT,
        profile_image MEDIUMBLOB,
        profile_image_type VARCHAR(50),
        id_proof_image MEDIUMBLOB,
        id_proof_image_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE nurses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        phone VARCHAR(20),
        experience VARCHAR(50),
        address TEXT,
        emergency_contact TEXT,
        nurse_image MEDIUMBLOB,
        nurse_image_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE visits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT,
        visit_date DATE DEFAULT (CURRENT_DATE),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
        FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
      )`,

      `CREATE TABLE lab_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        visit_id INT,
        report_name VARCHAR(255) NOT NULL,
        report_data MEDIUMBLOB NOT NULL,
        report_type VARCHAR(50),
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
        FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
      )`,

      `CREATE TABLE vitals (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        visit_id INT,
        heart_rate INT,
        blood_pressure VARCHAR(20),
        temperature DECIMAL(5,2),
        weight DECIMAL(5,2),
        height DECIMAL(5,2),
        symptoms TEXT,
        recorded_by VARCHAR(100),
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
        FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE SET NULL
      )`,

      `CREATE TABLE prescriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        visit_id INT NOT NULL,
        diagnosis TEXT,
        notes TEXT,
        photo_data MEDIUMBLOB,
        photo_type VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
      )`,

      `CREATE TABLE medications (
        id INT AUTO_INCREMENT PRIMARY KEY,
        prescription_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        dosage VARCHAR(100),
        frequency VARCHAR(100),
        duration VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON DELETE CASCADE
      )`,
    ]

    // Execute all table creation queries
    for (const tableQuery of tables) {
      await connection.execute(tableQuery)
      console.log("Created table successfully")
    }

    // Create default doctor
    const hashedPassword = await bcrypt.hash("admin123", 10)
    await connection.execute("INSERT INTO doctors (name, email, password, specialty) VALUES (?, ?, ?, ?)", [
      "Dr. Admin",
      "admin@hospital.com",
      hashedPassword,
      "General Medicine",
    ])

    // Create sample patients
    const samplePatients = [
      ["John Doe", 45, "Male", "+1-555-0123", "john.doe@email.com", "O+", "Jane Doe - 555-0124", "123 Main St, City"],
      [
        "Jane Smith",
        32,
        "Female",
        "+1-555-0125",
        "jane.smith@email.com",
        "A+",
        "John Smith - 555-0126",
        "456 Oak Ave, City",
      ],
      [
        "Bob Johnson",
        58,
        "Male",
        "+1-555-0127",
        "bob.johnson@email.com",
        "B+",
        "Mary Johnson - 555-0128",
        "789 Pine St, City",
      ],
    ]

    for (const patient of samplePatients) {
      await connection.execute(
        "INSERT INTO patients (fullname, age, gender, phone, email, blood_group, emergency_contact, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        patient,
      )
    }

    // Create sample vitals with symptoms
    await connection.execute(
      "INSERT INTO vitals (patient_id, heart_rate, blood_pressure, temperature, symptoms, recorded_by) VALUES (?, ?, ?, ?, ?, ?)",
      [1, 72, "120/80", 98.6, "Chest pain, shortness of breath", "Nurse Johnson"],
    )

    await connection.execute(
      "INSERT INTO vitals (patient_id, heart_rate, blood_pressure, temperature, symptoms, recorded_by) VALUES (?, ?, ?, ?, ?, ?)",
      [2, 68, "110/70", 99.1, "Headache, dizziness", "Nurse Smith"],
    )

    await connection.execute(
      "INSERT INTO vitals (patient_id, heart_rate, blood_pressure, temperature, symptoms, recorded_by) VALUES (?, ?, ?, ?, ?, ?)",
      [3, 75, "130/85", 98.4, "Joint pain, swelling", "Nurse Johnson"],
    )

    return NextResponse.json({
      success: true,
      message: "Complete database setup successful!",
      details: {
        tablesCreated: [
          "doctors",
          "patients",
          "nurses",
          "visits",
          "lab_reports",
          "vitals",
          "prescriptions",
          "medications",
        ],
        defaultDoctor: {
          email: "admin@hospital.com",
          password: "admin123",
        },
        samplePatients: 3,
        sampleVitals: 3,
      },
    })
  } catch (error: any) {
    console.error("Database setup error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to setup database",
        error: error.message,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
