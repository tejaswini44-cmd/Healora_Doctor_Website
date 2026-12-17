const express = require("express")
const cors = require("cors")
const dotenv = require("dotenv")

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Import routes
const authRoutes = require("./routes/auth")
const patientsRoutes = require("./routes/patients")
const visitsRoutes = require("./routes/visits")
const prescriptionsRoutes = require("./routes/prescriptions")

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend server is running",
    timestamp: new Date().toISOString(),
    port: PORT,
  })
})

// Routes
app.use("/api/auth", authRoutes)
app.use("/api/patients", patientsRoutes)
app.use("/api/visits", visitsRoutes)
app.use("/api/prescriptions", prescriptionsRoutes)

// Lab reports route (simple implementation)
app.get("/api/lab-reports/patient/:patientId", (req, res) => {
  console.log(`Lab reports requested for patient: ${req.params.patientId}`)
  // For now, return empty array since you don't have lab reports yet
  res.json({
    success: true,
    data: [],
    message: "No lab reports found",
  })
})

// Catch-all for undefined routes
app.use("*", (req, res) => {
  console.log(`404 - Route not found: ${req.method} ${req.originalUrl}`)
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
})

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Server error:", error)
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: error.message,
  })
})

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`)
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`)
  console.log(`👥 Patients API: http://localhost:${PORT}/api/patients`)
  console.log(`🏥 Visits API: http://localhost:${PORT}/api/visits`)
})

module.exports = app
