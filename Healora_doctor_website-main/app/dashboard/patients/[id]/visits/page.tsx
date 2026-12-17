"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Eye, Calendar, RefreshCw, PlusCircle, Bug } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

// Helper function to format dates consistently
function formatDateString(dateString: string | Date | null | undefined): string {
  if (!dateString) return ""

  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) {
      console.warn(`Invalid date: ${dateString}`)
      return String(dateString)
    }
    return date.toISOString().split("T")[0] // YYYY-MM-DD format
  } catch (error) {
    console.error(`Error formatting date: ${error}`)
    return String(dateString)
  }
}

export default function PatientVisitsPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const patientId = params.id

  const [patient, setPatient] = useState<any>(null)
  const [visits, setVisits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [debugInfo, setDebugInfo] = useState<any>(null)
  const [showDebug, setShowDebug] = useState(false)

  // Fetch debug data
  const fetchDebugData = useCallback(async () => {
    try {
      const timestamp = new Date().getTime()
      const debugResponse = await fetch(`/api/debug/visit/${patientId}?t=${timestamp}`)
      if (debugResponse.ok) {
        const data = await debugResponse.json()
        setDebugInfo(data)
      }
    } catch (error) {
      console.error("Error fetching debug data:", error)
    }
  }, [patientId])

  // Use useCallback to prevent recreation on each render
  const fetchData = useCallback(
    async (showRefreshing = false) => {
      try {
        if (showRefreshing) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }
        setError(null)

        // Add cache-busting timestamp to prevent caching
        const timestamp = new Date().getTime()

        // Fetch patient data
        try {
          const patientResponse = await fetch(`/api/patients/${patientId}?t=${timestamp}`)

          if (!patientResponse.ok) {
            console.warn(`Patient data not found: ${patientResponse.status} ${patientResponse.statusText}`)
            // Create a minimal patient object with the ID we have
            setPatient({
              name: "Unknown Patient",
              patient_id: patientId,
            })
          } else {
            const patientData = await patientResponse.json()
            setPatient(patientData.data || patientData)
          }
        } catch (patientError) {
          console.error("Error fetching patient data:", patientError)
          // Create a minimal patient object with the ID we have
          setPatient({
            name: "Unknown Patient",
            patient_id: patientId,
          })
        }

        // Fetch visits data
        try {
          const visitsResponse = await fetch(`/api/visits/patient/${patientId}?t=${timestamp}`)

          // If we get a 404, it means no visits found - this is not an error
          if (visitsResponse.status === 404) {
            console.log("No visits found for patient:", patientId)
            setVisits([])
            setLoading(false)
            setRefreshing(false)
            return
          }

          if (!visitsResponse.ok) {
            throw new Error(`Failed to fetch visits data: ${visitsResponse.status} ${visitsResponse.statusText}`)
          }

          let visitsData
          try {
            visitsData = await visitsResponse.json()
          } catch (parseError) {
            console.error("Error parsing visits JSON:", parseError)
            throw new Error("Invalid response format from server")
          }

          // Handle different response formats
          let visitsArray = []
          if (Array.isArray(visitsData)) {
            visitsArray = visitsData
          } else if (
            visitsData &&
            typeof visitsData === "object" &&
            visitsData.data &&
            Array.isArray(visitsData.data)
          ) {
            visitsArray = visitsData.data
          } else {
            console.error("Unexpected visits data format:", visitsData)
            throw new Error("Received invalid visits data format from server")
          }

          // Log each visit for debugging
          visitsArray.forEach((visit, index) => {
            console.log(`Visit ${index}:`, {
              id: visit.id,
              date: visit.visit_date || visit.date,
              formatted: formatDateString(visit.visit_date || visit.date),
            })
          })

          // FIX: Sort the visits array safely
          try {
            // Make sure visitsArray is an array and has elements
            if (Array.isArray(visitsArray) && visitsArray.length > 0) {
              // Create a copy of the array to avoid mutation issues
              const sortedVisits = [...visitsArray].sort((a, b) => {
                // Handle null/undefined objects
                if (!a && !b) return 0
                if (!a) return 1
                if (!b) return -1

                // Get date values with fallbacks
                const dateA = formatDateString(a.date || a.visit_date)
                const dateB = formatDateString(b.date || b.visit_date)

                // Handle null/undefined dates
                if (!dateA && !dateB) return 0
                if (!dateA) return 1
                if (!dateB) return -1

                // Safe date comparison
                try {
                  const timeA = new Date(dateA).getTime()
                  const timeB = new Date(dateB).getTime()
                  return timeB - timeA // newest first
                } catch (e) {
                  console.error("Error comparing dates:", e)
                  return 0
                }
              })

              visitsArray = sortedVisits
            }
          } catch (sortError) {
            console.error("Error sorting visits:", sortError)
            // Continue with unsorted array rather than failing
          }

          setVisits(visitsArray || [])
        } catch (visitsError) {
          console.error("Error fetching visits data:", visitsError)
          // Don't throw an error for 404 - just set empty visits
          if (visitsError instanceof Error && visitsError.message.includes("404")) {
            setVisits([])
          } else {
            throw visitsError instanceof Error ? visitsError : new Error("Failed to load visits data")
          }
        }

        // Fetch debug data
        await fetchDebugData()
      } catch (error) {
        console.error("Error fetching data:", error)
        let errorMessage = "Failed to load data"

        if (error instanceof Error) {
          errorMessage = error.message
        } else if (typeof error === "string") {
          errorMessage = error
        }

        setError(errorMessage)

        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        })
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [patientId, toast, fetchDebugData],
  )

  useEffect(() => {
    if (patientId) {
      fetchData()
    }
  }, [patientId, fetchData])

  const handleRefresh = () => {
    fetchData(true)
  }

  const handleBack = () => {
    router.push(`/dashboard/patients/${patientId}`)
  }

  const handleViewVisit = (visit: any) => {
    // Check if visit is null or undefined
    if (!visit) {
      toast({
        title: "Error",
        description: "Invalid visit data",
        variant: "destructive",
      })
      return
    }

    // Get the date from either date or visit_date property
    const visitDate = visit.date || visit.visit_date

    if (!visitDate) {
      toast({
        title: "Error",
        description: "Visit date is missing",
        variant: "destructive",
      })
      return
    }

    try {
      // Format date as YYYY-MM-DD for URL
      const formattedDate = formatDateString(visitDate)
      router.push(`/dashboard/patients/${patientId}/visits/${formattedDate}`)
    } catch (e) {
      console.error("Error formatting date for navigation:", e)
      toast({
        title: "Error",
        description: "Invalid date format",
        variant: "destructive",
      })
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return "Unknown Date"
    try {
      const options: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" }
      return new Date(dateString).toLocaleDateString(undefined, options)
    } catch (e) {
      console.error("Error formatting date:", e)
      return dateString
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <Button variant="outline" onClick={handleBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowDebug(!showDebug)}
            className="text-amber-600 border-amber-200"
          >
            <Bug className="mr-2 h-4 w-4" />
            {showDebug ? "Hide Debug" : "Debug"}
          </Button>
        </div>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Medical History</CardTitle>
          <CardDescription>
            {patient?.name || "Unknown Patient"} (ID: {patient?.patient_id || patientId})
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
              <p className="font-medium">Failed to fetch visits</p>
              <p className="text-sm mt-1">{error}</p>
              <Button variant="outline" onClick={handleRefresh} className="mt-3">
                Try Again
              </Button>
            </div>
          )}

          {showDebug && debugInfo && (
            <div className="mb-6 bg-amber-50 border border-amber-200 p-4 rounded-md">
              <h3 className="font-medium text-amber-800 mb-2">Debug Information</h3>
              <div className="overflow-auto max-h-96">
                <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(debugInfo, null, 2)}</pre>
              </div>
            </div>
          )}

          {!visits || visits.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No visits found</h3>
              <p className="mt-1 text-sm text-gray-500">This patient has no recorded visits.</p>
              <Button
                variant="outline"
                onClick={() => router.push(`/dashboard/patients/${patientId}/add-visit`)}
                className="mt-4"
              >
                <PlusCircle className="mr-2 h-4 w-4" />
                Add New Visit
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {visits.map((visit, index) => (
                <div key={visit?.id || index} className="p-4 border rounded-md flex justify-between items-center">
                  <div>
                    <p className="font-medium">{formatDate(visit?.date || visit?.visit_date || "Unknown Date")}</p>
                    <p className="text-sm text-gray-500">{visit?.diagnosis || "Unknown"}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {(visit?.has_prescription || visit?.prescription_id) && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Prescription
                      </span>
                    )}
                    <Button variant="outline" size="sm" onClick={() => handleViewVisit(visit)}>
                      <Eye className="mr-1 h-4 w-4" /> View
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
