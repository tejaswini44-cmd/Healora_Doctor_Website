import { NextResponse } from "next/server"
import mysql from "mysql2/promise"

export async function GET() {
  let connection: any = null

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
      port: Number.parseInt(process.env.DB_PORT || process.env.MYSQL_PORT || "3306"),
      user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      password: process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || "",
      database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "healora_d",
    })

    // Get all tables
    const [tables] = await connection.execute("SHOW TABLES")
    console.log("All tables:", tables)

    // Check specifically for visits-related tables
    const visitsTables = []
    for (const table of tables) {
      const tableName = Object.values(table)[0] as string
      if (tableName.toLowerCase().includes("visit")) {
        const [columns] = await connection.execute(`SHOW COLUMNS FROM ${tableName}`)
        visitsTables.push({
          tableName,
          columns: columns,
        })
      }
    }

    // Also check for sample data in visits tables
    const sampleData = []
    for (const tableInfo of visitsTables) {
      try {
        const [rows] = await connection.execute(`SELECT * FROM ${tableInfo.tableName} LIMIT 5`)
        sampleData.push({
          tableName: tableInfo.tableName,
          sampleRows: rows,
        })
      } catch (error) {
        console.error(`Error getting sample data from ${tableInfo.tableName}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      allTables: tables,
      visitsTables: visitsTables,
      sampleData: sampleData,
      databaseInfo: {
        host: process.env.DB_HOST || process.env.MYSQL_HOST || "localhost",
        database: process.env.DB_DATABASE || process.env.MYSQL_DATABASE || "healora_d",
        user: process.env.DB_USER || process.env.MYSQL_USER || "root",
      },
    })
  } catch (error: any) {
    console.error("Database schema check error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        errorCode: error.code,
        sqlMessage: error.sqlMessage,
      },
      { status: 500 },
    )
  } finally {
    if (connection) {
      await connection.end()
    }
  }
}
