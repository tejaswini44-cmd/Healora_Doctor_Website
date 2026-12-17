const mysql = require("mysql2")

// Database configuration
const dbConfig = {
  host: process.env.MYSQL_HOST || "localhost",
  user: process.env.MYSQL_USER || "root",
  password: process.env.MYSQL_PASSWORD || "root",
  database: process.env.MYSQL_DATABASE || "heal",
  port: Number.parseInt(process.env.MYSQL_PORT || "3306", 10),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
}

// Log database configuration (without sensitive data)
console.log("Database configuration:", {
  host: dbConfig.host,
  user: dbConfig.user,
  database: dbConfig.database,
  port: dbConfig.port,
  hasPassword: dbConfig.password ? "Yes" : "No",
})

// Create a connection pool
const pool = mysql.createPool(dbConfig)

// Test database connection
async function testConnection() {
  return new Promise((resolve, reject) => {
    pool.getConnection((err, connection) => {
      if (err) {
        console.error("Database connection failed:", err)
        console.error("Connection config:", {
          host: dbConfig.host,
          user: dbConfig.user,
          database: dbConfig.database,
          port: dbConfig.port,
        })

        // Check for specific error types
        if (err.code === "ECONNREFUSED") {
          console.error("Connection refused. Make sure MySQL server is running.")
        } else if (err.code === "ER_ACCESS_DENIED_ERROR") {
          console.error("Access denied. Check username and password.")
        } else if (err.code === "ER_BAD_DB_ERROR") {
          console.error("Database does not exist:", dbConfig.database)
        }

        reject(err)
        return
      }

      console.log("Database connection successful to", dbConfig.database)
      connection.release()
      resolve(true)
    })
  })
}

// Execute a query with detailed error handling
function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    console.log(`Executing SQL: ${sql}`)
    console.log(`With params:`, params)

    pool.getConnection((err, connection) => {
      if (err) {
        console.error("Error getting connection from pool:", err)
        console.error("Connection config:", {
          host: dbConfig.host,
          user: dbConfig.user,
          database: dbConfig.database,
          port: dbConfig.port,
        })

        // Provide more specific error messages
        let errorMessage = "Database connection error"
        if (err.code === "ECONNREFUSED") {
          errorMessage = "Database server is not running or connection was refused"
        } else if (err.code === "ER_ACCESS_DENIED_ERROR") {
          errorMessage = "Database access denied. Check credentials"
        } else if (err.code === "ER_BAD_DB_ERROR") {
          errorMessage = `Database '${dbConfig.database}' does not exist`
        }

        return reject(new Error(`${errorMessage}: ${err.message}`))
      }

      connection.query(sql, params, (error, results) => {
        connection.release() // Always release the connection

        if (error) {
          console.error("Query error:", error)
          console.error("Query was:", sql)
          console.error("Params were:", params)

          // Provide more specific error messages for common SQL errors
          let errorMessage = "Database query error"
          if (error.code === "ER_NO_SUCH_TABLE") {
            errorMessage = `Table '${error.sqlMessage.split("'")[1]}' does not exist`
          } else if (error.code === "ER_BAD_FIELD_ERROR") {
            errorMessage = `Unknown column in field list`
          }

          return reject(new Error(`${errorMessage}: ${error.message}`))
        }

        console.log(`Query successful, returned ${Array.isArray(results) ? results.length : 1} result(s)`)
        resolve(results)
      })
    })
  })
}

module.exports = {
  pool,
  query,
  testConnection,
}
