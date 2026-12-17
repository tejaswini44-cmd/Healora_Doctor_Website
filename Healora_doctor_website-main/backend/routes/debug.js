const express = require("express")
const router = express.Router()
const { query, testConnection } = require("../database/db")
const { authenticateToken } = require("../middleware/auth")

// Test database connection
router.get("/db-connection", authenticateToken, async (req, res) => {
  try {
    await testConnection()
    res.status(200).json({
      success: true,
      message: "Database connection successful",
    })
  } catch (error) {
    console.error("Database connection test failed:", error)
    res.status(500).json({
      success: false,
      message: "Database connection failed",
      error: error.message,
    })
  }
})

// Check database tables
router.get("/tables", authenticateToken, async (req, res) => {
  try {
    // First test the connection
    await testConnection()

    // Get list of tables in the database
    const tables = await query("SHOW TABLES")
    const tableNames = tables.map((table) => Object.values(table)[0])

    // Check for required tables
    const requiredTables = [
      "patients",
      "visits",
      "prescriptions",
      "medications",
      "vitals",
      "lab_reports",
      "doctors",
      "nurses",
      "users",
    ]

    const missingTables = requiredTables.filter((table) => !tableNames.includes(table))

    res.status(200).json({
      success: true,
      tables: tableNames,
      missingTables,
      allTablesExist: missingTables.length === 0,
    })
  } catch (error) {
    console.error("Error checking database tables:", error)
    res.status(500).json({
      success: false,
      message: "Failed to check database tables",
      error: error.message,
    })
  }
})

// Get database info
router.get("/db-info", authenticateToken, async (req, res) => {
  try {
    // Get database version
    const [versionResult] = await query("SELECT VERSION() as version")

    // Get database size
    const [sizeResult] = await query(`
      SELECT 
        table_schema as 'database',
        ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) as 'size_mb'
      FROM information_schema.tables
      WHERE table_schema = DATABASE()
      GROUP BY table_schema
    `)

    // Get table counts
    const tableCounts = {}
    const tables = ["patients", "visits", "prescriptions", "medications", "lab_reports"]

    for (const table of tables) {
      try {
        const [countResult] = await query(`SELECT COUNT(*) as count FROM ${table}`)
        tableCounts[table] = countResult.count
      } catch (error) {
        tableCounts[table] = "Table not found"
      }
    }

    res.status(200).json({
      success: true,
      version: versionResult.version,
      size: sizeResult ? sizeResult.size_mb : "Unknown",
      tableCounts,
    })
  } catch (error) {
    console.error("Error getting database info:", error)
    res.status(500).json({
      success: false,
      message: "Failed to get database info",
      error: error.message,
    })
  }
})

// Check uploads directory
router.get("/uploads", authenticateToken, async (req, res) => {
  const fs = require("fs")
  const path = require("path")

  try {
    const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads")

    // Check if directory exists
    const exists = fs.existsSync(uploadDir)

    // Get subdirectories if exists
    let subdirectories = []
    if (exists) {
      subdirectories = fs
        .readdirSync(uploadDir, { withFileTypes: true })
        .filter((dirent) => dirent.isDirectory())
        .map((dirent) => dirent.name)
    }

    res.status(200).json({
      success: true,
      uploadDirectory: uploadDir,
      exists,
      subdirectories,
      writable: exists ? fs.accessSync(uploadDir, fs.constants.W_OK) : false,
    })
  } catch (error) {
    console.error("Error checking uploads directory:", error)
    res.status(500).json({
      success: false,
      message: "Failed to check uploads directory",
      error: error.message,
    })
  }
})

module.exports = router
