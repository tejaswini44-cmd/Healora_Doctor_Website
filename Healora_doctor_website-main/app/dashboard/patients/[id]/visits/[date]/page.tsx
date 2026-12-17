"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  ArrowLeft,
  FileText,
  Eye,
  RefreshCw,
  Download,
  Calendar,
  AlertCircle,
  Heart,
  Activity,
  Thermometer,
  User,
  Stethoscope,
  Clock,
  Pill,
  Printer,
  Clipboard,
  BarChart3,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

// Interfaces matching the API response
interface VisitDetails {
  id: string
  patient_id: string
  patient_name: string
  patient_code: string
  doctor_id: string
  doctor_name: string
  visit_date: string
  visit_time?: string
  notes?: string
  symptoms?: string
  vitals?: any
  labReports?: LabReport[]
  prescriptions?: Prescription[]
}

interface LabReport {
  id: string
  report_id?: string
  visit_id: string
  report_type: string
  report_date: string
  upload_date?: string
  created_at?: string
  report_name: string
  file_name?: string
  test_name?: string
  results_summary?: string
  file_data?: string
  file_path?: string
  file_type?: string
  status?: string
  data_size?: number
}

interface Prescription {
  id: string
  prescription_id?: string
  visit_id: string
  diagnosis?: string
  notes?: string
  created_at?: string
  medications?: Medication[]
}

interface Medication {
  id: string
  name: string
  medication_name?: string
  dosage: string
  frequency: string
  duration: string
  created_at?: string
}

// Helper function to format dates for display
function formatDateForDisplay(dateString: string | Date | null | undefined): string {
  if (!dateString) return "N/A"
  try {
    let date: Date
    if (typeof dateString === "string") {
      if (dateString.includes("T")) {
        date = new Date(dateString)
      } else if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = dateString.split("-").map(Number)
        date = new Date(Date.UTC(year, month - 1, day))
      } else {
        date = new Date(dateString)
      }
    } else {
      date = dateString
    }

    if (isNaN(date.getTime())) return String(dateString)

    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    })
  } catch (error) {
    console.error(`Error formatting date for display: ${error}`)
    return String(dateString)
  }
}

// Additional helper to format API dates consistently
function formatAPIDate(dateString: string | Date | null | undefined): string {
  if (!dateString) return "N/A"
  try {
    let date: Date
    if (typeof dateString === "string") {
      if (dateString.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
        date = new Date(dateString)
      } else if (dateString.includes("T")) {
        date = new Date(dateString)
      } else if (dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
        const [year, month, day] = dateString.split("-").map(Number)
        date = new Date(Date.UTC(year, month - 1, day))
      } else {
        date = new Date(dateString)
      }
    } else {
      date = dateString
    }

    if (isNaN(date.getTime())) return String(dateString)

    if (typeof dateString === "string" && (dateString.includes(" ") || dateString.includes("T"))) {
      return date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } else {
      return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    }
  } catch (error) {
    console.error(`Error formatting API date: ${error}`)
    return String(dateString)
  }
}

// Helper function to format file size
function formatFileSize(bytes: number) {
  if (!bytes || bytes === 0) return "0 Bytes"
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}

// Helper to display vital values
function displayVital(value: any) {
  if (value === null || value === undefined || value === "" || String(value).toLowerCase() === "null") {
    return "N/A"
  }
  return String(value)
}

export default function VisitDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const patientId = params.id as string
  const visitDate = params.date as string // This will be YYYY-MM-DD (from URL)

  const [visitData, setVisitData] = useState<VisitDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchVisitDetails = async () => {
      if (!patientId || !visitDate) {
        setError("Patient ID or Visit Date is missing.")
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)
      setVisitData(null)

      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
        const timestamp = Date.now()
        console.log(`[VisitDetailsPage] Fetching visit details for patient ${patientId} on date ${visitDate}`)

        const response = await fetch(`${apiUrl}/visits/patient/${patientId}/date/${visitDate}?t=${timestamp}`, {
          headers: { "Cache-Control": "no-cache, no-store", Pragma: "no-cache" },
        })

        // Check if response is ok before trying to parse JSON
        if (!response.ok) {
          let errorMessage = `HTTP ${response.status}: ${response.statusText}`
          try {
            const errorData = await response.json()
            errorMessage = errorData.message || errorData.details || errorMessage
          } catch (jsonError) {
            // If we can't parse the error as JSON, use the status text
            console.log("Could not parse error response as JSON")
          }
          throw new Error(errorMessage)
        }

        const result = await response.json()
        console.log("[VisitDetailsPage] API Response:", result)

        if (result.success && result.data) {
          setVisitData(result.data)

          // Check if this is a "no visit" case
          if (!result.data.id && result.data.notes?.includes("No visit recorded for this date")) {
            console.log("[VisitDetailsPage] Patient found, but no visit for this specific date.")
          }
        } else {
          setError(result.message || "Failed to fetch visit details.")
          console.error("[VisitDetailsPage] API Error:", result.message)
        }
      } catch (err: any) {
        console.error("[VisitDetailsPage] Fetch error:", err)
        setError(`An error occurred: ${err.message || "Network error"}`)
      } finally {
        setLoading(false)
      }
    }

    fetchVisitDetails()
  }, [patientId, visitDate])

  const handleViewLabReport = async (report: LabReport) => {
    try {
      console.log("🔍 Attempting to view lab report:", report)
      if (report.id) {
        try {
          console.log(`📄 Fetching lab report blob for ID: ${report.id}`)
          const response = await fetch(`/api/lab-reports/${report.id}/blob`)
          if (response.ok) {
            const blobData = await response.blob()
            const blobUrl = URL.createObjectURL(blobData)
            window.open(blobUrl, "_blank")
            return
          } else {
            console.log("❌ Blob API failed with status:", response.status)
          }
        } catch (apiError) {
          console.log("API fetch failed, trying fallback method:", apiError)
        }
      }

      throw new Error("No valid file data or path found")
    } catch (error) {
      console.error("Error viewing lab report:", error)
      toast({
        title: "Error",
        description: "Failed to open lab report. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDownloadLabReport = async (report: LabReport) => {
    try {
      if (report.id) {
        const response = await fetch(`/api/lab-reports/${report.id}/download`)
        if (response.ok) {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement("a")
          a.href = url
          a.download = report.report_name || `lab-report-${report.id}.pdf`
          document.body.appendChild(a)
          a.click()
          window.URL.revokeObjectURL(url)
          document.body.removeChild(a)

          toast({
            title: "Download Started",
            description: `Downloading ${report.report_name || "lab report"}`,
          })
          return
        }
      }

      toast({
        title: "Download Failed",
        description: "Could not download the lab report. Please try viewing it instead.",
        variant: "destructive",
      })
    } catch (error) {
      console.error("Error downloading lab report:", error)
      toast({
        title: "Download Failed",
        description: "Failed to download lab report. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handlePrintVisitSummary = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="flex flex-col items-center gap-4 p-8 bg-white rounded-xl shadow-lg animate-pulse">
          <div className="h-12 w-12 rounded-full border-4 border-blue-600 border-t-transparent animate-spin"></div>
          <p className="text-blue-600 font-medium">Loading visit details...</p>
          <p className="text-sm text-gray-500">{formatDateForDisplay(visitDate)}</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
        <Button variant="ghost" asChild className="mb-6 hover:bg-white/50 transition-colors">
          <Link href={`/dashboard/patients/${patientId}`} className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> <span>Back to Patient</span>
          </Link>
        </Button>
        <div className="bg-white border border-red-200 rounded-xl shadow-lg overflow-hidden">
          <div className="bg-red-50 p-4 border-b border-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <h2 className="font-semibold text-red-700">Error Loading Visit Data</h2>
            </div>
          </div>
          <div className="p-6">
            <p className="text-gray-700 mb-4">{error}</p>
            <Button
              variant="outline"
              onClick={() => window.location.reload()}
              className="border-red-300 text-red-700 hover:bg-red-50"
            >
              <RefreshCw className="mr-2 h-4 w-4" /> Try Again
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Handle case where no visit exists for this date
  if (visitData && !visitData.id && visitData.notes?.includes("No visit recorded for this date")) {
    return (
      <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Button variant="ghost" asChild className="hover:bg-white/50 transition-colors">
              <Link href={`/dashboard/patients/${patientId}`} className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" /> <span>Back to Patient</span>
              </Link>
            </Button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Visit Details
            </h1>
          </div>
          <span className="text-sm text-gray-600 bg-white px-4 py-2 rounded-full shadow-sm">
            Patient: {visitData.patient_name} ({visitData.patient_code}) • {formatDateForDisplay(visitDate)}
          </span>
        </div>
        <div className="text-center py-12 bg-white rounded-xl shadow-lg border border-blue-100">
          <FileText className="h-20 w-20 text-gray-300 mx-auto mb-4" />
          <p className="text-2xl font-semibold text-gray-700 mb-2">No Visit Recorded</p>
          <p className="text-gray-500 max-w-md mx-auto mb-6">
            There is no visit recorded for patient {visitData.patient_name} on {formatDateForDisplay(visitDate)}.
          </p>
          <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 transition-colors">
            <Link href={`/dashboard/patients/${patientId}/add-visit?date=${visitDate}`}>Add Visit for this Date</Link>
          </Button>
        </div>
      </div>
    )
  }

  if (!visitData || !visitData.id) {
    return (
      <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
        <Button variant="ghost" asChild className="mb-6 hover:bg-white/50 transition-colors">
          <Link href={`/dashboard/patients/${patientId}`} className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> <span>Back to Patient</span>
          </Link>
        </Button>
        <div className="text-center py-12 bg-white rounded-xl shadow-lg">
          <AlertCircle className="h-16 w-16 text-amber-400 mx-auto mb-4" />
          <p className="text-xl font-semibold text-gray-700 mb-2">Visit Data Not Available</p>
          <p className="text-gray-500 max-w-md mx-auto mb-6">
            Could not load visit data. The visit might not exist or there was an issue with the data.
          </p>
          <div className="flex justify-center gap-4">
            <Button variant="outline" onClick={() => window.location.reload()}>
              <RefreshCw className="mr-2 h-4 w-4" /> Refresh
            </Button>
            <Button asChild>
              <Link href={`/dashboard/patients/${patientId}`}>Return to Patient</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen print:bg-white print:p-0">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild className="hover:bg-white/50 transition-colors">
            <Link href={`/dashboard/patients/${patientId}`} className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" /> <span>Back to Patient</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Visit Details
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrintVisitSummary}
                  className="flex items-center gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Print</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Print visit summary</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.reload()}
                  className="flex items-center gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>Refresh data</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <span className="text-sm bg-white px-4 py-2 rounded-full shadow-sm border border-blue-100">
            <span className="font-medium text-blue-800">{visitData.patient_name}</span>
            <span className="text-gray-500 mx-1">•</span>
            <span className="text-gray-600">{formatAPIDate(visitData.visit_date)}</span>
          </span>
        </div>
      </div>

      {/* Print Header - Only visible when printing */}
      <div className="hidden print:block print:mb-8">
        <div className="flex justify-between items-center border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-blue-800">Visit Summary</h1>
            <p className="text-gray-600">{formatDateForDisplay(visitData.visit_date)}</p>
          </div>
          <div className="text-right">
            <p className="font-medium text-lg">{visitData.patient_name}</p>
            <p className="text-gray-600">Patient ID: {visitData.patient_code}</p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 print:grid-cols-2">
        {/* Visit Information Card */}
        <Card className="shadow-lg hover:shadow-xl transition-shadow overflow-hidden print:shadow-none print:border">
          <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-t-xl print:bg-blue-100 print:rounded-none">
            <CardTitle className="text-white flex items-center gap-2 print:text-blue-800">
              <User className="h-5 w-5" />
              Visit Information
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-500">Patient</label>
                <p className="text-gray-900 font-medium">{visitData.patient_name}</p>
                <p className="text-sm text-gray-500">ID: {visitData.patient_code}</p>
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-500">Doctor</label>
                <p className="text-gray-900 font-medium flex items-center gap-1">
                  <Stethoscope className="h-4 w-4 text-blue-500" />
                  {visitData.doctor_name}
                </p>
              </div>
            </div>
            <Separator className="bg-gray-100" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-500">Date</label>
                <p className="text-gray-900 font-medium flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-green-500" />
                  {formatAPIDate(visitData.visit_date)}
                </p>
              </div>
              {visitData.visit_time && (
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-500">Time</label>
                  <p className="text-gray-900 font-medium flex items-center gap-1">
                    <Clock className="h-4 w-4 text-orange-500" />
                    {visitData.visit_time}
                  </p>
                </div>
              )}
            </div>
            {visitData.notes && (
              <>
                <Separator className="bg-gray-100" />
                <div className="space-y-1">
                  <label className="block text-sm font-medium text-gray-500">Notes</label>
                  <div className="text-gray-900 text-sm bg-gray-50 p-4 rounded-lg border border-gray-100">
                    {visitData.notes}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Vitals & Symptoms Card */}
        <Card className="shadow-lg hover:shadow-xl transition-shadow overflow-hidden print:shadow-none print:border">
          <CardHeader className="bg-gradient-to-r from-green-500 to-green-600 rounded-t-xl print:bg-green-100 print:rounded-none">
            <CardTitle className="text-white flex items-center gap-2 print:text-green-800">
              <Activity className="h-5 w-5" />
              Vitals & Symptoms
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {visitData.symptoms && (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-gray-500">Symptoms</label>
                <div className="text-gray-900 text-sm bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                  {visitData.symptoms}
                </div>
              </div>
            )}

            {visitData.vitals ? (
              <div className="space-y-4">
                {visitData.symptoms && <Separator className="bg-gray-100" />}
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-red-50 rounded-lg border border-red-100 transition-transform hover:scale-105">
                    <Heart className="h-6 w-6 text-red-500 mx-auto mb-1" />
                    <p className="text-xs text-gray-600">Blood Pressure</p>
                    <p className="font-semibold text-red-700">{displayVital(visitData.vitals.blood_pressure)}</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg border border-green-100 transition-transform hover:scale-105">
                    <Activity className="h-6 w-6 text-green-500 mx-auto mb-1" />
                    <p className="text-xs text-gray-600">Heart Rate</p>
                    <p className="font-semibold text-green-700">{displayVital(visitData.vitals.heart_rate)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-orange-50 rounded-lg border border-orange-100 transition-transform hover:scale-105">
                    <Thermometer className="h-6 w-6 text-orange-500 mx-auto mb-1" />
                    <p className="text-xs text-gray-600">Temperature</p>
                    <p className="font-semibold text-orange-700">{displayVital(visitData.vitals.temperature)}</p>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-100 transition-transform hover:scale-105">
                    <div className="h-6 w-6 text-blue-500 mx-auto mb-1">⚖️</div>
                    <p className="text-xs text-gray-600">Weight</p>
                    <p className="font-semibold text-blue-700">{displayVital(visitData.vitals.weight)}</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-100 transition-transform hover:scale-105">
                    <div className="h-6 w-6 text-purple-500 mx-auto mb-1">📏</div>
                    <p className="text-xs text-gray-600">Height</p>
                    <p className="font-semibold text-purple-700">{displayVital(visitData.vitals.height)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Activity className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No vitals recorded for this visit</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Prescriptions Section */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow mb-6 overflow-hidden print:shadow-none print:border">
        <CardHeader className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-t-xl print:bg-purple-100 print:rounded-none">
          <div className="flex justify-between items-center">
            <CardTitle className="text-white flex items-center gap-2 print:text-purple-800">
              <Pill className="h-5 w-5" />
              Prescriptions{" "}
              {visitData.prescriptions && visitData.prescriptions.length > 0 && `(${visitData.prescriptions.length})`}
            </CardTitle>
          </div>
          <CardDescription className="text-purple-100 print:text-purple-700">
            Medications prescribed during this visit
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {visitData.prescriptions && visitData.prescriptions.length > 0 ? (
            <div className="space-y-6">
              {visitData.prescriptions.map((prescription, index) => (
                <div
                  key={prescription.id || `prescription-${index}`}
                  className="border border-gray-200 rounded-lg p-5 hover:bg-gray-50 transition-colors"
                >
                  <div className="space-y-4">
                    {prescription.diagnosis && (
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <Clipboard className="h-4 w-4 text-purple-500" />
                          Diagnosis
                        </h3>
                        <div className="text-gray-700 bg-blue-50 p-4 rounded-lg border border-blue-100">
                          {prescription.diagnosis}
                        </div>
                      </div>
                    )}

                    {prescription.medications && prescription.medications.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
                          <Pill className="h-4 w-4 text-purple-500" />
                          Medications
                        </h4>
                        <div className="space-y-3">
                          {prescription.medications.map((medication, medIndex) => (
                            <div
                              key={medication.id || `medication-${medIndex}`}
                              className="bg-white border border-gray-100 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <h5 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                                    <span className="flex items-center justify-center w-5 h-5 bg-purple-100 rounded-full text-purple-700 text-xs font-bold">
                                      {medIndex + 1}
                                    </span>
                                    {medication.name || medication.medication_name}
                                  </h5>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                                    <div className="bg-gray-50 p-2 rounded border border-gray-100">
                                      <span className="font-medium text-gray-600 block mb-1">Dosage:</span>
                                      <p className="text-gray-900">{medication.dosage || "N/A"}</p>
                                    </div>
                                    <div className="bg-gray-50 p-2 rounded border border-gray-100">
                                      <span className="font-medium text-gray-600 block mb-1">Frequency:</span>
                                      <p className="text-gray-900">{medication.frequency || "N/A"}</p>
                                    </div>
                                    <div className="bg-gray-50 p-2 rounded border border-gray-100">
                                      <span className="font-medium text-gray-600 block mb-1">Duration:</span>
                                      <p className="text-gray-900">{medication.duration || "N/A"}</p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {prescription.notes && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                          <FileText className="h-4 w-4 text-purple-500" />
                          Notes
                        </h4>
                        <div className="text-gray-700 bg-gray-50 p-4 rounded-lg border border-gray-100 text-sm">
                          {prescription.notes}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                      <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                        {prescription.created_at ? formatAPIDate(prescription.created_at) : "Prescribed"}
                      </Badge>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <Pill className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-700 font-medium mb-1">No Prescriptions</p>
              <p className="text-gray-500 text-sm mb-4">No prescriptions were recorded for this visit</p>
              {/* <Button
                variant="outline"
                size="sm"
                className="print:hidden"
                onClick={() => router.push(`/dashboard/patients/${patientId}/prescribe?visitId=${visitData.id}`)}
              >
                Add Prescription
              </Button> */}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Lab Reports Section */}
      <Card className="shadow-lg hover:shadow-xl transition-shadow mb-6 overflow-hidden print:shadow-none print:border">
        <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-t-xl print:bg-blue-100 print:rounded-none">
          <div className="flex justify-between items-center">
            <CardTitle className="text-white flex items-center gap-2 print:text-blue-800">
              <FileText className="h-5 w-5" />
              Lab Reports{" "}
              {visitData.labReports && visitData.labReports.length > 0 && `(${visitData.labReports.length})`}
            </CardTitle>
          </div>
          <CardDescription className="text-blue-100 print:text-blue-700">
            Laboratory test results from this visit
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          {visitData.labReports && visitData.labReports.length > 0 ? (
            <div className="space-y-4">
              {visitData.labReports.map((report, index) => (
                <div
                  key={report.id || `lab-report-${index}`}
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="p-3 bg-blue-100 rounded-lg">
                        <FileText className="h-5 w-5 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{report.report_name || `Lab Report ${index + 1}`}</h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mt-1">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>{formatAPIDate(report.report_date || report.upload_date || report.created_at)}</span>
                          </div>
                          {report.report_type && (
                            <div className="flex items-center gap-1">
                              <span>•</span>
                              <span className="px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded-md text-xs">
                                {report.report_type}
                              </span>
                            </div>
                          )}
                          {report.data_size && (
                            <div className="flex items-center gap-1">
                              <span>•</span>
                              <span>{formatFileSize(report.data_size)}</span>
                            </div>
                          )}
                          <Badge variant="outline" className="ml-1 bg-green-50 text-green-700 border-green-200">
                            {report.status || "Available"}
                          </Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 print:hidden">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewLabReport(report)}
                        className="flex items-center gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadLabReport(report)}
                        className="flex items-center gap-1 border-blue-200 text-blue-700 hover:bg-blue-50"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-700 font-medium mb-1">No Lab Reports</p>
              <p className="text-gray-500 text-sm mb-4">No lab reports were recorded for this visit</p>

              {/* <Button
                variant="outline"
                size="sm"
                className="print:hidden"
                onClick={() =>
                  router.push(`/dashboard/patients/${patientId}/upload-lab-report?visitId=${visitData.id}`)
                }
              >
                Upload Lab Report
              </Button> */}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons - Only visible in screen mode */}
      <div className="flex flex-wrap justify-end gap-3 mt-8 print:hidden">
        <Button
          variant="outline"
          onClick={() => router.push(`/dashboard/patients/${patientId}/vitals-trends`)}
          className="flex items-center gap-2 border-green-200 text-green-700 hover:bg-green-50"
        >
          <BarChart3 className="h-4 w-4" />
          View Vitals Trends
        </Button>
        <Button
          onClick={() => router.push(`/dashboard/patients/${patientId}/prescribe?visitId=${visitData.id}`)}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          Add Prescription
        </Button>
      </div>

      {/* Print Footer - Only visible when printing */}
      <div className="hidden print:block print:mt-8 print:pt-4 print:border-t print:border-gray-200">
        <div className="flex justify-between text-sm text-gray-500">
          <div>Printed on: {new Date().toLocaleString()}</div>
          <div>Healthcare Dashboard System</div>
        </div>
      </div>
    </div>
  )
}
