/**
 * Utility functions for consistent date handling across the application
 */

/**
 * Formats a date string to YYYY-MM-DD format for database queries and URL parameters
 * Handles various input formats including ISO strings and date objects
 */
export function formatDateForDatabase(dateString: string | Date | null | undefined): string {
  if (!dateString) return ""

  try {
    const date = typeof dateString === "string" ? new Date(dateString) : dateString

    if (isNaN(date.getTime())) {
      console.error(`Invalid date: ${dateString}`)
      return String(dateString)
    }

    // Use local timezone to avoid UTC conversion issues
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")

    return `${year}-${month}-${day}`
  } catch (error) {
    console.error(`Error formatting date: ${error}`)
    return String(dateString)
  }
}

/**
 * Formats a date for display in the UI
 * @param dateString The date string to format
 * @param format The format to use (default: 'numeric')
 */
export function formatDateForDisplay(
  dateString: string | Date | null | undefined,
  format: "numeric" | "long" | "medium" | "short" = "numeric",
): string {
  if (!dateString) return "N/A"

  try {
    let date: Date

    if (typeof dateString === "string") {
      // If it's a date string, parse it carefully to avoid timezone issues
      if (dateString.includes("T")) {
        // ISO string with time
        date = new Date(dateString)
      } else {
        // Date-only string (YYYY-MM-DD), treat as local date
        const [year, month, day] = dateString.split("-").map(Number)
        date = new Date(year, month - 1, day)
      }
    } else {
      date = dateString
    }

    if (isNaN(date.getTime())) {
      return String(dateString)
    }

    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: format === "long" ? "long" : format === "medium" ? "short" : "numeric",
      day: "numeric",
      timeZone: "UTC", // Use UTC to prevent timezone shifts
    }

    return date.toLocaleDateString(undefined, options)
  } catch (error) {
    console.error(`Error formatting date for display: ${error}`)
    return String(dateString)
  }
}

/**
 * Compares two dates to check if they represent the same day
 */
export function isSameDay(date1: string | Date | null | undefined, date2: string | Date | null | undefined): boolean {
  if (!date1 || !date2) return false

  try {
    const d1 = typeof date1 === "string" ? new Date(date1) : date1
    const d2 = typeof date2 === "string" ? new Date(date2) : date2

    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) {
      return false
    }

    return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate()
  } catch (error) {
    console.error(`Error comparing dates: ${error}`)
    return false
  }
}

/**
 * Validates if a string is a valid date
 */
export function isValidDate(dateString: string | null | undefined): boolean {
  if (!dateString) return false

  try {
    const date = new Date(dateString)
    return !isNaN(date.getTime())
  } catch (error) {
    return false
  }
}
