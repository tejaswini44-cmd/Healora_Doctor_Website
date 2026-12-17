import { type NextRequest, NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function POST(request: NextRequest) {
  let connection: mysql.Connection | null = null

  try {
    // Connect without specifying a database
    const baseConfig = {
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "root",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
    }

    connection = await mysql.createConnection(baseConfig)

    // Create 'heal' database if it doesn't exist
    await connection.execute("CREATE DATABASE IF NOT EXISTS heal")

    // Switch to 'heal' database
    await connection.changeUser({ database: "heal" })

    // Create tables with your exact schema
    const tables = [
      `CREATE TABLE IF NOT EXISTS patients (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id VARCHAR(20) NOT NULL UNIQUE,
        name VARCHAR(100) NOT NULL,
        age INT,
        gender ENUM('Male','Female','Other'),
        phone VARCHAR(20),
        email VARCHAR(100),
        blood_type VARCHAR(10),
        emergency_contact TEXT,
        address TEXT,
        symptoms TEXT,
        profile_image VARCHAR(255),
        registration_date DATE NOT NULL,
        last_visit DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS visits (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        doctor_id INT,
        visit_date DATE,
        diagnosis TEXT,
        treatment TEXT,
        notes TEXT,
        symptoms TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
      )`,

      `CREATE TABLE IF NOT EXISTS doctors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        specialty VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`,

      `CREATE TABLE IF NOT EXISTS lab_reports (
        id INT AUTO_INCREMENT PRIMARY KEY,
        patient_id INT NOT NULL,
        visit_id INT,
        report_name VARCHAR(255) NOT NULL,
        report_data MEDIUMBLOB NOT NULL,
        report_type VARCHAR(50),
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
      )`,

      `CREATE TABLE IF NOT EXISTS vitals (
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
        FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE
      )`,

      `CREATE TABLE IF NOT EXISTS prescriptions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        visit_id INT NOT NULL,
        diagnosis TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
      )`,

      `CREATE TABLE IF NOT EXISTS medications (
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
    }

    // Insert some sample data
    const samplePatients = [
      [
        "PAT000001",
        "John Doe",
        45,
        "Male",
        "+1-555-0123",
        "john.doe@email.com",
        "O+",
        "Jane Doe - 555-0124",
        "123 Main St, City",
        "Chest pain, shortness of breath",
        null,
        "2024-01-15",
      ],
      [
        "PAT000002",
        "Jane Smith",
        32,
        "Female",
        "+1-555-0125",
        "jane.smith@email.com",
        "A+",
        "John Smith - 555-0126",
        "456 Oak Ave, City",
        "Headache, dizziness",
        null,
        "2024-01-16",
      ],
      [
        "PAT000003",
        "Bob Johnson",
        58,
        "Male",
        "+1-555-0127",
        "bob.johnson@email.com",
        "B+",
        "Mary Johnson - 555-0128",
        "789 Pine St, City",
        "Joint pain, swelling",
        null,
        "2024-01-17",
      ],
    ]

    for (const patient of samplePatients) {
      await connection.execute(
        "INSERT IGNORE INTO patients (patient_id, name, age, gender, phone, email, blood_type, emergency_contact, address, symptoms, profile_image, registration_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        patient,
      )
    }

    return NextResponse.json({
      success: true,
      message: "Database 'heal' created successfully with sample data",
      data: {
        database: "heal",
        tablesCreated: ["patients", "visits", "doctors", "lab_reports", "vitals", "prescriptions", "medications"],
        samplePatientsAdded: 3,
      },
    })
  } catch (error: any) {
    console.error("Database creation error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create heal database",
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
