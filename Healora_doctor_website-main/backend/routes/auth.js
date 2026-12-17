const express = require("express")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const mysql = require("mysql2/promise")

const router = express.Router()

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  port: Number.parseInt(process.env.DB_PORT) || 3306,
}

// Login endpoint
router.post("/login", async (req, res) => {
  console.log("=== BACKEND LOGIN API CALLED ===")
  let connection

  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      })
    }

    console.log("Login attempt for:", email)

    connection = await mysql.createConnection(dbConfig)

    // Query doctors table
    const [rows] = await connection.execute(
      "SELECT id, name, email, password, specialty FROM doctors WHERE email = ?",
      [email],
    )

    const doctor = rows[0]

    if (!doctor) {
      return res.status(401).json({
        success: false,
        message: "Email not recognized. Please use the correct doctor email.",
      })
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, doctor.password)

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid password. Please try again.",
      })
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: doctor.id,
        email: doctor.email,
        name: doctor.name,
        role: "doctor",
      },
      process.env.JWT_SECRET || "your-secret-key-change-this",
      { expiresIn: "24h" },
    )

    console.log("✓ Login successful for:", doctor.name)

    res.json({
      success: true,
      message: "Login successful",
      data: {
        token,
        user: {
          id: doctor.id,
          name: doctor.name,
          email: doctor.email,
          specialty: doctor.specialty,
          role: "doctor",
        },
      },
    })
  } catch (error) {
    console.error("=== BACKEND LOGIN ERROR ===", error)
    res.status(500).json({
      success: false,
      message: "Could not connect to the server. Please try again.",
    })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Debug endpoint
router.get("/debug", async (req, res) => {
  console.log("=== BACKEND DEBUG API CALLED ===")
  let connection

  try {
    connection = await mysql.createConnection(dbConfig)

    const [rows] = await connection.execute("SELECT id, name, email FROM doctors WHERE email = ?", [
      "admin@hospital.com",
    ])

    const doctor = rows[0]

    res.json({
      success: true,
      message: "Debug info retrieved",
      data: {
        email: doctor?.email || "admin@hospital.com",
        testPassword: "admin123",
        doctorExists: !!doctor,
        doctorName: doctor?.name || "Dr. Admin",
        backendStatus: "Connected",
      },
    })
  } catch (error) {
    console.error("=== BACKEND DEBUG ERROR ===", error)
    res.status(500).json({
      success: false,
      message: "Debug info not available",
      error: error.message,
    })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Verify email endpoint
router.post("/verify-email", async (req, res) => {
  console.log("=== BACKEND VERIFY EMAIL API CALLED ===")
  let connection

  try {
    const { email } = req.body

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      })
    }

    connection = await mysql.createConnection(dbConfig)

    const [rows] = await connection.execute("SELECT id, name, email FROM doctors WHERE email = ?", [email])

    const doctor = rows[0]

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "No doctor account found with this email address",
      })
    }

    res.json({
      success: true,
      message: "Email verified successfully",
      data: {
        doctorId: doctor.id,
        name: doctor.name,
        email: doctor.email,
      },
    })
  } catch (error) {
    console.error("=== BACKEND VERIFY EMAIL ERROR ===", error)
    res.status(500).json({
      success: false,
      message: "Could not verify email. Please try again.",
    })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

// Reset password direct endpoint
router.post("/reset-password-direct", async (req, res) => {
  console.log("=== BACKEND RESET PASSWORD DIRECT API CALLED ===")
  let connection

  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      })
    }

    connection = await mysql.createConnection(dbConfig)

    // Check if doctor exists
    const [rows] = await connection.execute("SELECT id, name, email FROM doctors WHERE email = ?", [email])

    const doctor = rows[0]

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "No doctor account found with this email address",
      })
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(password, 10)

    // Update the doctor's password
    await connection.execute("UPDATE doctors SET password = ? WHERE email = ?", [hashedPassword, email])

    console.log("Password updated successfully for:", doctor.name)

    res.json({
      success: true,
      message: "Password reset successful",
      data: {
        doctorId: doctor.id,
        name: doctor.name,
        email: doctor.email,
      },
    })
  } catch (error) {
    console.error("=== BACKEND RESET PASSWORD DIRECT ERROR ===", error)
    res.status(500).json({
      success: false,
      message: "Could not reset password. Please try again.",
    })
  } finally {
    if (connection) {
      await connection.end()
    }
  }
})

module.exports = router
