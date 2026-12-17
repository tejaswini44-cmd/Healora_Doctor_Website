const jwt = require("jsonwebtoken")

// Get JWT secret from environment variable with a consistent fallback
const JWT_SECRET = process.env.JWT_SECRET || "9505093983"

// Middleware to authenticate JWT token
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"]
  const token = authHeader && authHeader.split(" ")[1]

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication token required" })
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      console.error("Token verification error:", err.message)

      // Check if token is expired
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({ success: false, message: "Token expired, please login again", expired: true })
      }

      return res.status(403).json({ success: false, message: "Invalid token", error: err.message })
    }

    // For single doctor setup, we just need to know it's a valid token
    req.user = { role: decoded.role || "doctor" }
    next()
  })
}

// Middleware to check user role
function authorizeRole(roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Authentication required" })
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Access denied" })
    }

    next()
  }
}

module.exports = {
  authenticateToken,
  authorizeRole,
  JWT_SECRET, // Export the secret for consistent use
}
