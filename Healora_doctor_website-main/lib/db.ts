import mysql from "mysql2/promise"

// Create a connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "root",
  database: process.env.DB_DATABASE || "heal",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

// Function to get the connection pool
export const getPool = () => pool

// Helper function for executing queries
export async function query(sql: string, params?: any[]) {
  const connection = await pool.getConnection()
  try {
    const [results] = await connection.execute(sql, params)
    return results
  } finally {
    connection.release()
  }
}
