// Database connection monitoring utility

interface ConnectionEvent {
  timestamp: Date
  success: boolean
  duration: number
  error?: string
}

class DatabaseMonitor {
  private static instance: DatabaseMonitor
  private connectionEvents: ConnectionEvent[] = []
  private maxEvents = 100

  private constructor() {}

  public static getInstance(): DatabaseMonitor {
    if (!DatabaseMonitor.instance) {
      DatabaseMonitor.instance = new DatabaseMonitor()
    }
    return DatabaseMonitor.instance
  }

  public async monitorConnection(connectionFn: () => Promise<any>): Promise<any> {
    const startTime = Date.now()
    let success = false
    let error: Error | null = null
    let result

    try {
      result = await connectionFn()
      success = true
      return result
    } catch (err) {
      error = err as Error
      throw err
    } finally {
      const duration = Date.now() - startTime
      this.logConnection({
        timestamp: new Date(),
        success,
        duration,
        error: error?.message,
      })
    }
  }

  private logConnection(event: ConnectionEvent): void {
    this.connectionEvents.push(event)

    // Keep only the most recent events
    if (this.connectionEvents.length > this.maxEvents) {
      this.connectionEvents = this.connectionEvents.slice(-this.maxEvents)
    }

    // Log to console
    if (event.success) {
      console.log(`DB Connection successful - Duration: ${event.duration}ms`)
    } else {
      console.error(`DB Connection failed - Duration: ${event.duration}ms - Error: ${event.error}`)
    }
  }

  public getConnectionStats(): {
    totalConnections: number
    successfulConnections: number
    failedConnections: number
    averageDuration: number
    recentErrors: string[]
  } {
    const totalConnections = this.connectionEvents.length
    const successfulConnections = this.connectionEvents.filter((e) => e.success).length
    const failedConnections = totalConnections - successfulConnections

    const totalDuration = this.connectionEvents.reduce((sum, event) => sum + event.duration, 0)
    const averageDuration = totalConnections > 0 ? totalDuration / totalConnections : 0

    // Get the 5 most recent errors
    const recentErrors = this.connectionEvents
      .filter((e) => !e.success && e.error)
      .slice(-5)
      .map((e) => `${e.timestamp.toISOString()}: ${e.error}`)

    return {
      totalConnections,
      successfulConnections,
      failedConnections,
      averageDuration,
      recentErrors,
    }
  }
}

export const dbMonitor = DatabaseMonitor.getInstance()

// Helper function to create a monitored database connection
export async function createMonitoredConnection() {
  return dbMonitor.monitorConnection(async () => {
    const mysql = require("mysql2/promise")

    // Enhanced database configuration with better fallbacks
    const dbConfig = {
      host: process.env.MYSQL_HOST || process.env.DB_HOST || "localhost",
      user: process.env.MYSQL_USER || process.env.DB_USER || "root",
      password: process.env.MYSQL_PASSWORD || process.env.DB_PASSWORD || "",
      database: process.env.MYSQL_DATABASE || process.env.DB_DATABASE || "heal",
      port: Number.parseInt(process.env.MYSQL_PORT || process.env.DB_PORT || "3306"),
      connectTimeout: 60000,
    }

    // Debug log the configuration (without password)
    console.log("Database config:", {
      host: dbConfig.host,
      user: dbConfig.user,
      database: dbConfig.database,
      port: dbConfig.port,
      hasPassword: !!dbConfig.password,
    })

    // Check if we have the required credentials
    if (!dbConfig.user) {
      throw new Error("Database user is required. Please set MYSQL_USER or DB_USER environment variable.")
    }

    if (!dbConfig.password) {
      console.warn("No database password provided. This may cause connection issues.")
    }

    const connection = await mysql.createConnection(dbConfig)

    return connection
  })
}
