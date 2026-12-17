import { NextResponse } from "next/server"

export async function GET() {
  let connection
  try {
    const mysql = require("mysql2/promise")

    // Test different database configurations
    const configs = [
      {
        name: "Primary Config",
        config: {
          host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
          user: process.env.MYSQL_USER || process.env.DB_USER || "root",
          password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "root",
          database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
          port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
        },
      },
      {
        name: "No Password Config",
        config: {
          host: "localhost",
          user: "root",
          database: "healora_d",
          port: 3306,
        },
      },
      {
        name: "Alternative Database",
        config: {
          host: "localhost",
          user: "root",
          password: "",
          database: "heal",
          port: 3306,
        },
      },
    ]

    const results = []

    for (const { name, config } of configs) {
      try {
        console.log(`Testing ${name}:`, {
          host: config.host,
          user: config.user,
          database: config.database,
          port: config.port,
          hasPassword: !!config.password,
        })

        connection = await mysql.createConnection(config)

        // Test the connection with a simple query
        const [result] = await connection.execute("SELECT 1 as test")

        await connection.end()
        connection = null

        results.push({
          name,
          status: "SUCCESS",
          config: {
            host: config.host,
            user: config.user,
            database: config.database,
            port: config.port,
            hasPassword: !!config.password,
          },
          testResult: result,
        })

        console.log(`${name} connection successful`)
        break // Use the first successful connection
      } catch (error) {
        if (connection) {
          try {
            await connection.end()
          } catch (closeError) {
            console.error("Error closing failed connection:", closeError)
          }
          connection = null
        }

        results.push({
          name,
          status: "FAILED",
          config: {
            host: config.host,
            user: config.user,
            database: config.database,
            port: config.port,
            hasPassword: !!config.password,
          },
          error: error instanceof Error ? error.message : "Unknown error",
        })

        console.log(`${name} connection failed:`, error instanceof Error ? error.message : error)
      }
    }

    return NextResponse.json({
      success: true,
      message: "Database connection test completed",
      results,
      environment: {
        MYSQL_HOST: process.env.MYSQL_HOST || "not set",
        MYSQL_USER: process.env.MYSQL_USER || "not set",
        MYSQL_DATABASE: process.env.MYSQL_DATABASE || "not set",
        MYSQL_PORT: process.env.MYSQL_PORT || "not set",
        MYSQL_PASSWORD: process.env.MYSQL_PASSWORD ? "set" : "not set",
        DB_HOST: process.env.DB_HOST || "not set",
        DB_USER: process.env.DB_USER || "not set",
        DB_DATABASE: process.env.DB_DATABASE || "not set",
        DB_PORT: process.env.DB_PORT || "not set",
        DB_PASSWORD: process.env.DB_PASSWORD ? "set" : "not set",
      },
    })
  } catch (error) {
    console.error("Database connection test error:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Database connection test failed",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      try {
        await connection.end()
      } catch (closeError) {
        console.error("Error closing database connection:", closeError)
      }
    }
  }
}
