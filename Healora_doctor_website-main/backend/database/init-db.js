const mysql = require("mysql2/promise")
const fs = require("fs")
const path = require("path")
const bcrypt = require("bcryptjs")
require("dotenv").config()

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT) || 3306,
}

console.log("Database configuration:", {
  host: dbConfig.host,
  user: dbConfig.user,
  database: dbConfig.database,
  port: dbConfig.port,
  hasPassword: dbConfig.password ? "Yes" : "No",
})

async function initializeDatabase() {
  let connection

  try {
    // Create connection without database first
    const connectionWithoutDB = await mysql.createConnection({
      host: dbConfig.host,
      user: dbConfig.user,
      password: dbConfig.password,
      port: dbConfig.port,
    })

    // Create database if it doesn't exist
    await connectionWithoutDB.execute(`CREATE DATABASE IF NOT EXISTS \`${dbConfig.database}\``)
    console.log(`Database ${dbConfig.database} created or already exists`)
    await connectionWithoutDB.end()

    // Now connect to the specific database
    connection = await mysql.createConnection(dbConfig)
    console.log("Connected to database successfully")

    // Create tables in the correct order (dependencies matter)
    console.log("Creating tables in correct order...")

    // 1. Create doctors table first (no dependencies)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS doctors (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        specialty VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        doctor_image varchar(300)
      )
    `)
    console.log("✓ Doctors table created")

    // 2. Create patients table - MATCHING YOUR EXACT SCHEMA
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS patients (
        id INT NOT NULL AUTO_INCREMENT,
        patient_id VARCHAR(20) NOT NULL UNIQUE,
        fullname VARCHAR(100) NOT NULL,
        age INT,
        gender ENUM('Male','Female','Other'),
        phone VARCHAR(20),
        email VARCHAR(100),
        blood_group VARCHAR(10),
        emergency_contact TEXT,
        address TEXT,
        profile_image MEDIUMBLOB,
        profile_image_type VARCHAR(50),
        id_proof_image MEDIUMBLOB,
        id_proof_image_type VARCHAR(50),
        created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `)
    console.log("✓ Patients table created")

    // Create trigger for auto-generating patient_id
    await connection.execute(`
      CREATE TRIGGER IF NOT EXISTS before_insert_patients
      BEFORE INSERT ON patients
      FOR EACH ROW
      BEGIN
        IF NEW.patient_id IS NULL OR NEW.patient_id = '' THEN
          SET NEW.patient_id = CONCAT('PAT', LPAD((SELECT IFNULL(MAX(id), 0) + 1 FROM patients), 6, '0'));
        END IF;
      END
    `)
    console.log("✓ Patients trigger created")

    // 3. Create nurses table (no dependencies)
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS nurses (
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
      )
    `)
    console.log("✓ Nurses table created")

    // 4. Create visits table - MATCHING YOUR EXACT SCHEMA
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS visits (
        id INT NOT NULL AUTO_INCREMENT,
        patient_id VARCHAR(20) NOT NULL,
        doctor_id INT DEFAULT 1,
        visit_date DATE NOT NULL DEFAULT (CURRENT_DATE),
        visit_time TIME NOT NULL DEFAULT (CURRENT_TIME),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        KEY (patient_id),
        CONSTRAINT fk_visits_patient FOREIGN KEY (patient_id) REFERENCES patients(patient_id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `)
    console.log("✓ Visits table created")

    // 5. Create vitals table - MATCHING YOUR EXACT SCHEMA
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS vitals (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        patient_id VARCHAR(30) NOT NULL,
        visit_id INT NOT NULL,
        heart_rate INT NOT NULL,
        blood_pressure VARCHAR(20) NOT NULL,
        temperature DECIMAL(5,2) NOT NULL,
        weight DECIMAL(5,2) NOT NULL,
        height DECIMAL(5,2) NOT NULL,
        symptoms VARCHAR(50) NOT NULL,
        recorded_by VARCHAR(100) NOT NULL,
        recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(patient_id),
        FOREIGN KEY (visit_id) REFERENCES visits(id)
      )
    `)
    console.log("✓ Vitals table created")

    // 6. Create prescriptions table - MATCHING YOUR EXACT SCHEMA
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS prescriptions (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        visit_id INT NOT NULL,
        diagnosis TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (visit_id) REFERENCES visits(id)
      )
    `)
    console.log("✓ Prescriptions table created")

    // 7. Create medications table - MATCHING YOUR EXACT SCHEMA
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS medications (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        prescription_id INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        dosage VARCHAR(100),
        frequency VARCHAR(100),
        duration VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (prescription_id) REFERENCES prescriptions(id)
      )
    `)
    console.log("✓ Medications table created")

    // 8. Create lab_reports table - MATCHING YOUR EXACT SCHEMA
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS lab_reports (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        patient_id VARCHAR(20) NOT NULL,
        visit_id INT,
        report_name VARCHAR(255) NOT NULL,
        report_data MEDIUMBLOB NOT NULL,
        report_type VARCHAR(50),
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (patient_id) REFERENCES patients(patient_id),
        FOREIGN KEY (visit_id) REFERENCES visits(id)
      )
    `)
    console.log("✓ Lab reports table created")

    // Create default doctor
    await createDefaultDoctor(connection)

    // Add sample patients (updated for new structure)
    await addSamplePatients(connection)

    console.log("🎉 Database initialization completed successfully!")

    // Show final table count
    const [tables] = await connection.execute("SHOW TABLES")
    console.log(`Total tables created: ${tables.length}`)
    console.log("Tables:", tables.map((row) => Object.values(row)[0]).join(", "))
  } catch (error) {
    console.error("Error initializing database:", error)
    throw error
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}

async function createDefaultDoctor(connection) {
  try {
    // Check if default doctor exists
    const [existing] = await connection.execute("SELECT COUNT(*) as count FROM doctors WHERE email = ?", [
      "admin@hospital.com",
    ])

    if (existing[0].count === 0) {
      const hashedPassword = await bcrypt.hash("admin123", 10)

      await connection.execute("INSERT INTO doctors (name, email, password, specialty) VALUES (?, ?, ?, ?)", [
        "Dr. Admin",
        "admin@hospital.com",
        hashedPassword,
        "General Medicine",
      ])

      console.log("✓ Default doctor created: admin@hospital.com / admin123")
    } else {
      console.log("✓ Default doctor already exists")
    }
  } catch (error) {
    console.error("Error creating default doctor:", error)
  }
}

async function addSamplePatients(connection) {
  try {
    const [existing] = await connection.execute("SELECT COUNT(*) as count FROM patients")

    if (existing[0].count === 0) {
      await connection.execute(`
        INSERT INTO patients (fullname, age, gender, phone, email, blood_group, emergency_contact, address) VALUES 
        ('John Doe', 45, 'Male', '+1-555-0123', 'john.doe@email.com', 'O+', 'Jane Doe - 555-0124', '123 Main St, City'),
        ('Jane Smith', 32, 'Female', '+1-555-0125', 'jane.smith@email.com', 'A+', 'John Smith - 555-0126', '456 Oak Ave, City'),
        ('Bob Johnson', 58, 'Male', '+1-555-0127', 'bob.johnson@email.com', 'B+', 'Mary Johnson - 555-0128', '789 Pine St, City')
      `)
      console.log("✓ Sample patients added")
    } else {
      console.log("✓ Sample patients already exist")
    }
  } catch (error) {
    console.error("Error adding sample patients:", error)
  }
}

// Run initialization
initializeDatabase()
  .then(() => {
    console.log("Database initialization completed")
    process.exit(0)
  })
  .catch((error) => {
    console.error("Database initialization failed:", error)
    process.exit(1)
  })
