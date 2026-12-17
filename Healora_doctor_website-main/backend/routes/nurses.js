const express = require("express")
const router = express.Router()
const multer = require("multer")
const path = require("path")
const fs = require("fs")
const bcrypt = require("bcrypt")
const { query } = require("../database/db")
const { authenticateToken } = require("../middleware/auth")

// Set up multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads", "nurses")
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }
    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname))
  },
})

const upload = multer({ storage })

// Get all nurses
router.get("/", authenticateToken, async (req, res) => {
  try {
    const nurses = await query("SELECT * FROM nurses ORDER BY created_at DESC")

    // Get count of nurses
    const [countResult] = await query("SELECT COUNT(*) as total FROM nurses")
    const total = countResult.total

    res.status(200).json({
      success: true,
      data: nurses,
      meta: {
        total,
      },
    })
  } catch (error) {
    console.error("Error fetching nurses:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Get a specific nurse
router.get("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    // Get nurse details
    const nurses = await query("SELECT * FROM nurses WHERE id = ? OR nurse_id = ?", [id, id])

    if (nurses.length === 0) {
      return res.status(404).json({ success: false, message: "Nurse not found" })
    }

    const nurse = nurses[0]

    res.status(200).json({
      success: true,
      data: nurse,
    })
  } catch (error) {
    console.error("Error fetching nurse:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Create a new nurse
router.post("/", authenticateToken, upload.single("image"), async (req, res) => {
  try {
    const { name, email, phone, experience } = req.body

    // Check if email already exists
    const existingNurse = await query("SELECT * FROM nurses WHERE email = ?", [email])
    if (existingNurse.length > 0) {
      return res.status(400).json({ success: false, message: "Email already in use" })
    }

    // Generate unique nurse ID (e.g., N-001, N-002)
    const [lastNurse] = await query("SELECT nurse_id FROM nurses ORDER BY id DESC LIMIT 1")

    let nurseId

    if (lastNurse && lastNurse.nurse_id) {
      const lastId = Number.parseInt(lastNurse.nurse_id.split("-")[1])
      nurseId = `N-${String(lastId + 1).padStart(3, "0")}`
    } else {
      nurseId = "N-001"
    }

    // Process image if uploaded
    let imagePath = null
    if (req.file) {
      imagePath = req.file.filename
    }

    // Insert nurse directly without user reference
    const result = await query(
      `INSERT INTO nurses (
        nurse_id, name, email, phone, experience, profile_image
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [nurseId, name, email, phone, experience, imagePath],
    )

    res.status(201).json({
      success: true,
      message: "Nurse created successfully",
      data: {
        id: result.insertId,
        nurse_id: nurseId,
        name,
        email,
        phone,
        experience,
        profile_image: imagePath,
      },
    })
  } catch (error) {
    console.error("Error creating nurse:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Update a nurse
router.put("/:id", authenticateToken, upload.single("image"), async (req, res) => {
  try {
    const { id } = req.params
    const { name, phone, experience } = req.body

    // Process image if uploaded
    let imagePath = null
    if (req.file) {
      imagePath = req.file.filename

      // Delete old image if exists
      const [nurse] = await query("SELECT profile_image FROM nurses WHERE id = ? OR nurse_id = ?", [id, id])

      if (nurse && nurse.profile_image) {
        const oldImagePath = path.join(
          process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads", "nurses"),
          nurse.profile_image,
        )

        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath)
        }
      }
    }

    // Find which ID field to use (id or nurse_id)
    const [nurse] = await query("SELECT id FROM nurses WHERE id = ? OR nurse_id = ?", [id, id])

    if (!nurse) {
      return res.status(404).json({ success: false, message: "Nurse not found" })
    }

    // Build the update query dynamically based on what was provided
    const updateFields = []
    const queryParams = []

    if (name) {
      updateFields.push("name = ?")
      queryParams.push(name)
    }

    if (phone) {
      updateFields.push("phone = ?")
      queryParams.push(phone)
    }

    if (experience) {
      updateFields.push("experience = ?")
      queryParams.push(experience)
    }

    if (imagePath) {
      updateFields.push("profile_image = ?")
      queryParams.push(imagePath)
    }

    // Add nurse ID as the last parameter
    queryParams.push(nurse.id)

    // Update nurse
    await query(`UPDATE nurses SET ${updateFields.join(", ")} WHERE id = ?`, queryParams)

    res.status(200).json({
      success: true,
      message: "Nurse updated successfully",
    })
  } catch (error) {
    console.error("Error updating nurse:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

// Delete a nurse
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params

    // Find which ID field to use (id or nurse_id)
    const [nurse] = await query("SELECT id, profile_image FROM nurses WHERE id = ? OR nurse_id = ?", [id, id])

    if (!nurse) {
      return res.status(404).json({ success: false, message: "Nurse not found" })
    }

    // Delete nurse image if exists
    if (nurse.profile_image) {
      const imagePath = path.join(
        process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads", "nurses"),
        nurse.profile_image,
      )

      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath)
      }
    }

    // Delete nurse
    await query("DELETE FROM nurses WHERE id = ?", [nurse.id])

    res.status(200).json({
      success: true,
      message: "Nurse deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting nurse:", error)
    res.status(500).json({ success: false, message: "Server error" })
  }
})

module.exports = router
