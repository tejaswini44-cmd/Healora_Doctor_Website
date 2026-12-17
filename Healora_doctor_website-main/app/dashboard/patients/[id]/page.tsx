"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  Activity,
  Heart,
  Thermometer,
  Eye,
  FileText,
  PlusCircle,
  Loader2,
  TrendingUp,
  Download,
  AlertCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"

// Helper function to format dates consistently to YYYY-MM-DD
function formatDateToYYYYMMDD(dateString: string | Date | null | undefined): string {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) {
      // Handle cases where dateString might already be YYYY-MM-DD
      if (typeof dateString === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString
      }
      console.warn(`Invalid date for YYYYMMDD: ${dateString}`)
      return String(dateString)
    }
    const year = date.getFullYear()
    const month = (date.getMonth() + 1).toString().padStart(2, "0")
    const day = date.getDate().toString().padStart(2, "0")
    return `${year}-${month}-${day}`
  } catch (error) {
    console.error(`Error formatting date to YYYYMMDD: ${error}`)
    return String(dateString)
  }
}

// Helper function to format dates for display (e.g., MM/DD/YYYY)
function formatDateForDisplay(dateString: string | Date | null | undefined): string {
  if (!dateString) return "N/A"
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) {
      // Handle cases where dateString might already be YYYY-MM-DD and needs conversion
      if (typeof dateString === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        const [year, month, day] = dateString.split("-").map(Number)
        const adjustedDate = new Date(year, month - 1, day) // Month is 0-indexed
        if (!isNaN(adjustedDate.getTime())) {
          return adjustedDate.toLocaleDateString("en-US", {
            month: "numeric",
            day: "numeric",
            year: "numeric",
          })
        }
      }
      console.warn(`Invalid date for display: ${dateString}`)
      return String(dateString)
    }
    return date.toLocaleDateString("en-US", {
      month: "numeric",
      day: "numeric",
      year: "numeric",
    })
  } catch (error) {
    console.error(`Error formatting date for display: ${error}`)
    return String(dateString)
  }
}

// Function to get image URL for patient photos
const getPatientImageUrl = (patientData: any) => {
  if (patientData?.patient_id || patientData?.id) {
    return `/api/patients/${patientData.patient_id || patientData.id}/photo`
  }
  return "/placeholder.svg?width=96&height=96"
}

export default function PatientDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const patientId = params.id as string

  const [patientData, setPatientData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [labReports, setLabReports] = useState<any[]>([])
  const [medicalHistory, setMedicalHistory] = useState<any[]>([])
  const [vitalsData, setVitalsData] = useState<any>(null)
  const [lastVisitDate, setLastVisitDate] = useState<string>("N/A")
  const [hasVisitToday, setHasVisitToday] = useState<boolean>(false)
  const [labReportsLoading, setLabReportsLoading] = useState(false)
  const [labReportsError, setLabReportsError] = useState<string | null>(null)

  // Enhanced lab report fetching function
  const fetchLabReports = async (patientId: string, targetDate: string | null = null) => {
    setLabReportsLoading(true)
    setLabReportsError(null)

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
    const timestamp = Date.now()
    const todayYYYYMMDD = targetDate || formatDateToYYYYMMDD(new Date())

    try {
      console.log(`🧪 Fetching lab reports for patient ${patientId} for date: ${todayYYYYMMDD}`)

      // Try date-specific endpoint first
      const reportUrl = `${apiUrl}/lab-reports/patient/${patientId}/date/${todayYYYYMMDD}?t=${timestamp}`
      console.log(`Trying date-specific URL: ${reportUrl}`)

      const response = await fetch(reportUrl)

      if (response.ok) {
        const result = await response.json()
        console.log(`Date-specific lab reports response:`, result)

        // Handle direct array response or wrapped response
        let reports = []
        if (Array.isArray(result)) {
          reports = result
        } else if (result.success && result.data) {
          reports = Array.isArray(result.data) ? result.data : [result.data]
        } else if (result.data) {
          reports = Array.isArray(result.data) ? result.data : [result.data]
        }

        if (reports.length > 0) {
          // Remove duplicates and ensure all reports are for today
          const uniqueReports = reports.reduce((acc: any[], report: any) => {
            const reportDate = formatDateToYYYYMMDD(
              report.uploaded_at || report.report_date || report.date || report.created_at,
            )
            if (reportDate === todayYYYYMMDD && report.id && !acc.find((r) => r.id === report.id)) {
              acc.push(report)
            } else if (!report.id) {
              // Keep reports without ID for now
              acc.push(report)
            }
            return acc
          }, [])

          setLabReports(uniqueReports)
          console.log(`✅ Found ${uniqueReports.length} lab reports for ${todayYYYYMMDD}`)
          return
        }
      }

      // If no reports found, try fallback to general endpoint
      console.log(`Date-specific endpoint failed, trying general patient endpoint`)
      const fallbackUrl = `${apiUrl}/lab-reports/patient/${patientId}?t=${timestamp}`
      console.log(`Trying general URL: ${fallbackUrl}`)

      const fallbackResponse = await fetch(fallbackUrl)

      if (fallbackResponse.ok) {
        const fallbackResult = await fallbackResponse.json()
        console.log(`General lab reports response:`, fallbackResult)

        let allReports = []
        if (Array.isArray(fallbackResult)) {
          allReports = fallbackResult
        } else if (fallbackResult.success && fallbackResult.data) {
          allReports = Array.isArray(fallbackResult.data) ? fallbackResult.data : [fallbackResult.data]
        } else if (fallbackResult.data) {
          allReports = Array.isArray(fallbackResult.data) ? fallbackResult.data : [fallbackResult.data]
        }

        // Filter for today's reports
        const todaysReports = allReports.filter((report: any) => {
          const reportDate = formatDateToYYYYMMDD(
            report.uploaded_at || report.report_date || report.date || report.created_at,
          )
          return reportDate === todayYYYYMMDD
        })

        // Remove duplicates by ID
        const uniqueReports = todaysReports.reduce((acc: any[], report: any) => {
          if (report.id && !acc.find((r) => r.id === report.id)) {
            acc.push(report)
          } else if (!report.id) {
            acc.push(report)
          }
          return acc
        }, [])

        setLabReports(uniqueReports)
        console.log(`✅ Found ${uniqueReports.length} unique lab reports for ${todayYYYYMMDD}`)
      } else {
        console.log(`Both endpoints failed`)
        setLabReports([])
      }
    } catch (error: any) {
      console.error("❌ Error fetching lab reports:", error)
      setLabReportsError(error.message)
      setLabReports([])
    } finally {
      setLabReportsLoading(false)
    }
  }

  // Enhanced lab report viewing function
  const viewLabReport = async (reportId: number, reportName: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
      const viewUrl = `${apiUrl}/lab-reports/${reportId}/blob`

      console.log(`Opening lab report: ${reportName} (ID: ${reportId})`)
      console.log(`URL: ${viewUrl}`)

      // Try to open in new tab
      const newWindow = window.open(viewUrl, "_blank")

      if (!newWindow) {
        // If popup blocked, show user message
        toast({
          title: "Popup Blocked",
          description: `Please allow popups to view the lab report, or copy this URL: ${viewUrl}`,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error opening lab report:", error)
      toast({
        title: "Error",
        description: "Failed to open lab report. Please try again.",
        variant: "destructive",
      })
    }
  }

  // Enhanced download function
  const downloadLabReport = async (reportId: number, reportName: string) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
      const downloadUrl = `${apiUrl}/lab-reports/${reportId}/download`

      console.log(`Downloading lab report: ${reportName} (ID: ${reportId})`)

      const response = await fetch(downloadUrl)
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `${reportName}_${reportId}.pdf`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)

        toast({
          title: "Download Started",
          description: `Downloading ${reportName}`,
        })
      } else {
        throw new Error(`Download failed: ${response.status}`)
      }
    } catch (error: any) {
      console.error("Error downloading lab report:", error)
      toast({
        title: "Download Failed",
        description: "Failed to download lab report. Please try again.",
        variant: "destructive",
      })
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  useEffect(() => {
    const fetchPatientData = async () => {
      setLoading(true)
      setError(null)
      setHasVisitToday(false)
      setVitalsData(null)

      const timestamp = Date.now()
      const todayYYYYMMDD = formatDateToYYYYMMDD(new Date())
      console.log(`Today's date (YYYY-MM-DD): ${todayYYYYMMDD}`)

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"

      try {
        console.log(`=== FETCHING PATIENT DATA FOR ${patientId} VIA ${apiUrl} ===`)
        const patientResponse = await fetch(`${apiUrl}/patients/${patientId}?t=${timestamp}`)
        if (!patientResponse.ok) {
          throw new Error(`Failed to fetch patient data: ${patientResponse.status} ${patientResponse.statusText}`)
        }
        const patientResult = await patientResponse.json()
        if (!patientResult.success || !patientResult.data) {
          throw new Error(patientResult.message || "Patient data not found or invalid format")
        }
        const patientInfo = patientResult.data
        setPatientData(patientInfo)
        console.log("✅ Patient data loaded:", patientInfo)

        console.log(`🔍 Fetching visits for patient ${patientId} via ${apiUrl}/visits/patient/${patientId}`)
        const visitsResponse = await fetch(`${apiUrl}/visits/patient/${patientId}?t=${timestamp}`)
        if (!visitsResponse.ok) {
          throw new Error(`Failed to fetch visits: ${visitsResponse.status} ${visitsResponse.statusText}`)
        }
        const visitsResult = await visitsResponse.json()
        console.log("Visits API Response:", JSON.stringify(visitsResult, null, 2))

        if (visitsResult.success && Array.isArray(visitsResult.data)) {
          const allVisits = visitsResult.data
          setMedicalHistory(allVisits)
          console.log(`📋 Received ${allVisits.length} visits.`)

          if (allVisits.length > 0) {
            const latestVisitOverall = allVisits[0]
            setLastVisitDate(formatDateForDisplay(latestVisitOverall.visit_date || latestVisitOverall.date))
          }

          const todayVisit = allVisits.find((visit: any) => {
            const visitDateYYYYMMDD = formatDateToYYYYMMDD(visit.visit_date || visit.date)
            console.log(`Comparing visit date ${visitDateYYYYMMDD} with today ${todayYYYYMMDD}`)
            return visitDateYYYYMMDD === todayYYYYMMDD
          })

          if (todayVisit) {
            console.log("🎉 Found a visit for today:", JSON.stringify(todayVisit, null, 2))
            setHasVisitToday(true)
            if (todayVisit.vitals) {
              console.log("🩺 Setting vitals data from today's visit:", todayVisit.vitals)
              setVitalsData(todayVisit.vitals)
            } else {
              console.log("⚠️ Today's visit found, but no vitals data attached to it.")
              setVitalsData(null)
            }
          } else {
            console.log("ℹ️ No visit found for today.")
            setHasVisitToday(false)
            setVitalsData(null)
          }
        } else {
          console.warn("⚠️ Visits data not found or in unexpected format:", visitsResult.message)
          setMedicalHistory([])
        }

        // Fetch lab reports for today
        await fetchLabReports(patientId, todayYYYYMMDD)
      } catch (err: any) {
        console.error("❌ Error in fetchPatientData (main try-catch):", err)
        const errorMessage = err instanceof Error ? err.message : "An unknown error occurred"
        setError(errorMessage)
        toast({
          title: "Error",
          description: `Failed to load patient details: ${errorMessage}`,
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    if (patientId) {
      fetchPatientData()
    }
  }, [patientId, toast])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 dark:text-blue-400" />
          <p className="text-blue-600 dark:text-blue-400">Loading patient data...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <Button variant="ghost" asChild className="mb-4">
          <Link href="/dashboard" className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </Button>
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4" />
            <p className="font-medium">Error Loading Patient Data</p>
          </div>
          <p className="text-sm mt-1">{error}</p>
          <Button
            variant="outline"
            onClick={() => window.location.reload()}
            className="mt-4 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300"
          >
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  const displayVital = (value: any) => {
    if (value === null || value === undefined || value === "" || String(value).toLowerCase() === "null") {
      return "No data"
    }
    return String(value)
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Button variant="ghost" asChild className="mb-4">
        <Link href="/dashboard" className="flex items-center gap-2 text-gray-900 dark:text-gray-100">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Dashboard</span>
        </Link>
      </Button>

      {patientData && (
        <div className="rounded-lg bg-white dark:bg-gray-800 p-6 shadow-sm border border-blue-100 dark:border-gray-700">
          <div className="flex flex-col items-start gap-6 md:flex-row">
            <Avatar className="h-24 w-24 border-4 border-blue-100 dark:border-gray-600">
              <AvatarImage
                src={getPatientImageUrl(patientData) || "/placeholder.svg"}
                alt={patientData?.fullname || patientData?.name || "Patient"}
                onError={(e) => {
                  console.log("Failed to load patient image, using placeholder")
                  e.currentTarget.src = "/placeholder.svg?width=96&height=96"
                }}
              />
              <AvatarFallback className="text-2xl bg-blue-100 dark:bg-gray-700 text-blue-700 dark:text-blue-300">
                {(patientData?.fullname || patientData?.name || "P").charAt(0)}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                  {patientData?.fullname || patientData?.name}
                </h1>
                <Badge
                  variant="outline"
                  className="bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700"
                >
                  {patientData?.patient_id || patientId}
                </Badge>
              </div>

              <div className="grid gap-1 text-sm text-gray-500 dark:text-gray-400 sm:grid-cols-2 md:grid-cols-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-700 dark:text-blue-300">Age:</span> {patientData?.age || "N/A"}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-700 dark:text-blue-300">Gender:</span>{" "}
                  {patientData?.gender || "N/A"}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-700 dark:text-blue-300">Blood Type:</span>{" "}
                  {patientData?.blood_group || "N/A"}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-700 dark:text-blue-300">Phone:</span>{" "}
                  {patientData?.phone || "N/A"}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-700 dark:text-blue-300">Email:</span>{" "}
                  {patientData?.email || "N/A"}
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-blue-700 dark:text-blue-300">Last Visit:</span> {lastVisitDate}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {hasVisitToday && vitalsData ? (
        <Card className="shadow-sm border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-t-lg">
            <div className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-blue-800 dark:text-blue-200">Today's Vitals</CardTitle>
                <CardDescription className="dark:text-gray-400">Vital signs recorded for today's visit</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
                <Card className="border-blue-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center">
                      <Heart className="mb-2 h-8 w-8 text-red-500" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Blood Pressure</p>
                      <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                        {displayVital(vitalsData?.blood_pressure)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-blue-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center">
                      <Activity className="mb-2 h-8 w-8 text-green-500" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Heart Rate</p>
                      <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                        {displayVital(vitalsData?.heart_rate)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-blue-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center">
                      <Thermometer className="mb-2 h-8 w-8 text-orange-500" />
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Temperature</p>
                      <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                        {displayVital(vitalsData?.temperature)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-blue-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mb-2 h-8 w-8 text-blue-500"
                        aria-label="Weight Icon"
                      >
                        <path d="M12 2L2 12h5v8h10v-8h5L12 2z" />
                      </svg>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Weight</p>
                      <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                        {displayVital(vitalsData?.weight)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-blue-100 dark:border-gray-700 shadow-sm bg-white dark:bg-gray-800">
                  <CardContent className="pt-6">
                    <div className="flex flex-col items-center text-center">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mb-2 h-8 w-8 text-purple-500"
                        aria-label="Height Icon"
                      >
                        <path d="M12 2v20M2 12h20" />
                      </svg>
                      <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Height</p>
                      <p className="text-xl font-bold text-blue-800 dark:text-blue-200">
                        {displayVital(vitalsData?.height)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="flex justify-between items-center">
                <Button
                  variant="outline"
                  onClick={() => router.push(`/dashboard/patients/${patientId}/vitals-trends`)}
                  className="flex items-center gap-2 border-green-200 dark:border-green-700 text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/30"
                >
                  <TrendingUp className="h-4 w-4" />
                  View Vitals Trends
                </Button>
                <Button
                  onClick={() => {
                    const today = formatDateToYYYYMMDD(new Date())
                    router.push(`/dashboard/patients/${patientId}/prescribe?visitDate=${today}`)
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white dark:bg-blue-700 dark:hover:bg-blue-600"
                >
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Write Prescription
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="shadow-sm border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
          <CardHeader>
            <CardTitle className="text-gray-700 dark:text-gray-300">Latest Vitals</CardTitle>
            <CardDescription className="dark:text-gray-400">Most recent vital signs on record</CardDescription>
          </CardHeader>
          <CardContent className="pt-6 text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No Vitals Recorded</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {hasVisitToday
                ? "No vitals were recorded for today's visit."
                : "No visit scheduled for today, or no vitals recorded."}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Lab Reports Card */}
      <Card className="shadow-sm border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-t-lg">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-blue-800 dark:text-blue-200">
                Lab Reports for Today ({new Date().toLocaleDateString()})
                {labReports.length > 0 && ` (${labReports.length})`}
              </CardTitle>
              <CardDescription className="dark:text-gray-400">Today's lab reports</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchLabReports(patientId)}
              disabled={labReportsLoading}
              className="border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
            >
              {labReportsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Refresh"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          {labReportsLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
              <span className="ml-2 text-blue-600 dark:text-blue-400">Loading lab reports...</span>
            </div>
          ) : labReportsError ? (
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-300 px-4 py-3 rounded">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                <p className="font-medium">Error loading lab reports</p>
              </div>
              <p className="text-sm mt-1">{labReportsError}</p>
              <Button variant="outline" size="sm" onClick={() => fetchLabReports(patientId)} className="mt-2">
                Try Again
              </Button>
            </div>
          ) : labReports && labReports.length > 0 ? (
            <div className="space-y-4">
              {labReports.map((report, index) => (
                <div
                  key={`lab-report-${report.id || index}-${report.report_name || "unknown"}`}
                  className="flex items-center justify-between rounded-lg border border-blue-100 dark:border-gray-700 p-4 hover:bg-blue-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <FileText className="h-8 w-8 text-blue-500" />
                    <div>
                      <p className="font-medium text-blue-800 dark:text-blue-200">
                        {report.report_name || report.name || "Lab Report"}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Report ID: {report.id || "N/A"} •{" "}
                        {formatDateForDisplay(
                          report.report_date || report.date || report.created_at || report.uploaded_at,
                        )}
                      </p>
                      {report.test_type && (
                        <p className="text-xs text-gray-400 dark:text-gray-500">Test Type: {report.test_type}</p>
                      )}
                      {report.data_size && (
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          Size: {formatFileSize(report.data_size)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      variant="outline"
                      className="border-green-200 dark:border-green-700 text-green-700 dark:text-green-300"
                    >
                      {report.status || "Available"}
                    </Badge>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => viewLabReport(report.id, report.report_name || report.name)}
                        className="flex items-center gap-1 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                      >
                        <Eye className="h-4 w-4" /> View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadLabReport(report.id, report.report_name || report.name)}
                        className="flex items-center gap-1 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                      >
                        <Download className="h-4 w-4" /> Download
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">
                No Lab Reports for Today ({new Date().toLocaleDateString()})
              </h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                There are no lab reports available for this patient for today.
              </p>
              <div className="flex gap-2 justify-center mt-4">
                {/* <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchLabReports(patientId)}
                  className="border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                >
                  Refresh
                </Button> */}
                {/* <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push(`/dashboard/patients/${patientId}/lab-reports`)}
                  className="border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                >
                  View All Lab Reports
                </Button> */}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/30 dark:to-blue-800/30 rounded-t-lg">
          <CardTitle className="text-blue-800 dark:text-blue-200">Medical History</CardTitle>
          <CardDescription className="dark:text-gray-400">Previous patient visits and diagnoses</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {medicalHistory && medicalHistory.length > 0 ? (
            <div className="space-y-4">
              {medicalHistory.map((visit, index) => (
                <div
                  key={`visit-${visit.id || index}`}
                  className="rounded-lg border border-blue-100 dark:border-gray-700 p-4 hover:bg-blue-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                    <div>
                      <p className="font-medium text-blue-800 dark:text-blue-200">
                        Visit on {formatDateForDisplay(visit.visit_date || visit.date)}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300">Doctor: {visit.doctor_name || "N/A"}</p>
                      {visit.diagnosis && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Diagnosis: {visit.diagnosis}</p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        router.push(
                          `/dashboard/patients/${patientId}/visits/${formatDateToYYYYMMDD(visit.visit_date || visit.date)}`,
                        )
                      }
                      className="mt-2 sm:mt-0 flex items-center gap-1 border-blue-200 dark:border-blue-700 text-blue-700 dark:text-blue-300"
                    >
                      <Eye className="h-4 w-4" /> View Details
                    </Button>
                  </div>
                  {visit.notes && (
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 border-t border-blue-100 dark:border-gray-700 pt-2">
                      Notes: {visit.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  vectorEffect="non-scaling-stroke"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-gray-100">No Medical History</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                No previous visits found for this patient.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
