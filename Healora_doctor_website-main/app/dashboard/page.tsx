"use client"

import { useState, useEffect } from "react"
import { Users, UserPlus, Clock, Calendar, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useCookies } from "react-cookie"

// Define the Patient type
interface Patient {
  id: string
  patient_id?: string
  name: string
  fullname?: string
  age?: number
  gender?: string
  last_visit_date?: string
  profile_image?: string
  last_visit?: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [cookies, setCookie, removeCookie] = useCookies(["token"])
  const [currentTime, setCurrentTime] = useState(new Date())
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [patients, setPatients] = useState<Patient[]>([])
  const [patientCounts, setPatientCounts] = useState({
    total: 0,
    new: 0,
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  // Function to check if a date is today
  const isToday = (dateString: string): boolean => {
    if (!dateString) return false
    const today = new Date()
    const date = new Date(dateString)

    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }

  // Function to get today's date in YYYY-MM-DD format
  const getTodayString = (): string => {
    const today = new Date()
    return today.toISOString().split("T")[0]
  }

  // Function to handle token expiration
  const handleTokenExpiration = () => {
    console.log("Token expired, redirecting to login")
    // Clear token from storage
    localStorage.removeItem("token")
    removeCookie("token", { path: "/" })

    // Redirect to login with expired flag
    window.location.href = "/?expired=true"
  }

  // Function to fetch patients and counts from the API
  const fetchPatients = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // FORCE using Next.js API route only
      console.log("Fetching patients from Next.js API route: /api/patients")

      const response = await fetch("/api/patients", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-cache",
          Pragma: "no-cache",
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      // console.log("=== PATIENT DATA RECEIVED FROM API ===", data)

      if (data.success) {
        const allPatients = data.data || []
        // console.log("=== PROCESSING PATIENTS ===", allPatients)

        // Process patients with proper symptoms formatting
        const processedPatients = allPatients.map((patient: any) => {
          // console.log(`Processing patient: ${patient.name}`)
          // console.log(`Raw symptoms: "${patient.symptoms}"`)
          // console.log(`Formatted symptoms: "${formatSymptoms(patient.symptoms)}"`)

          return {
            id: patient.id || patient.patient_id,
            patient_id: patient.patient_id || patient.id,
            name: patient.name || patient.fullname || "Unknown",
            fullname: patient.fullname || patient.name,
            age: patient.age || null,
            gender: patient.gender || null,
            symptoms: patient.symptoms, // Keep raw symptoms for formatting later
            last_visit_date: patient.last_visit_date,
            registration_date: patient.registration_date || patient.created_at,
            profile_image: patient.profile_image,
            last_visit: patient.last_visit_date, // For backward compatibility
          }
        })

        // console.log("=== FINAL PROCESSED PATIENTS ===", processedPatients)
        setPatients(processedPatients)

        // Calculate today's new patients count
        const todaysPatientsCount = processedPatients.filter((patient: Patient) =>
          isToday(patient.registration_date || ""),
        ).length

        setPatientCounts({
          total: data.meta?.total || processedPatients.length || 0,
          new: todaysPatientsCount,
        })
        setError(null)

        console.log(`Found ${todaysPatientsCount} patients registered today`)
      } else {
        throw new Error(data.message || "Failed to fetch patients")
      }
    } catch (error: any) {
      console.error("Error fetching patients:", error)
      setError("Failed to load patient data from database.")
      setPatients([])
      setPatientCounts({
        total: 0,
        new: 0,
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPatients()

    // Refresh every 5 minutes to catch new patients and daily reset
    const interval = setInterval(fetchPatients, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.patient_id?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // Get patients registered TODAY only (daily reset functionality)
  const recentPatients = patients
    .filter((patient) => isToday(patient.registration_date || ""))
    .sort((a, b) => {
      // Sort by registration time (newest first)
      const dateA = a.registration_date ? new Date(a.registration_date).getTime() : 0
      const dateB = b.registration_date ? new Date(b.registration_date).getTime() : 0
      return dateB - dateA
    })

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
  }

  // Function to get image URL with better error handling
  const getImageUrl = (patient: Patient) => {
    // First try to get from BLOB API endpoint
    if (patient.patient_id || patient.id) {
      return `/api/patients/${patient.patient_id || patient.id}/photo`
    }

    // Fallback to placeholder
    return "/placeholder.svg?height=40&width=40&text=No+Image"
  }

  // Function to get patient display name
  const getPatientDisplayName = (patient: Patient) => {
    return patient.fullname || patient.name || "Unknown Patient"
  }

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <section className="rounded-lg bg-gradient-to-r from-teal-600 to-teal-700 p-6 shadow-lg text-white">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <h1 className="text-2xl font-bold text-white md:text-3xl">Welcome, Dr. Sarah Johnson</h1>
            <p className="mt-2 text-teal-100">Here's what's happening with your patients today.</p>
            <div className="mt-4 flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-teal-100">
                <Calendar className="h-4 w-4" />
                <span>{formatDate(currentTime)}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-teal-100">
                <Clock className="h-4 w-4" />
                <span>{formatTime(currentTime)}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white bg-opacity-10 border-none text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-teal-100">Total Patients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-teal-100" />
                  <span className="text-2xl font-bold text-white">{patientCounts.total}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white bg-opacity-10 border-none text-white">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-teal-100">New Patients</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-teal-100" />
                  <span className="text-2xl font-bold text-white">{patientCounts.new}</span>
                </div>
                <p className="mt-1 text-xs text-teal-100">Today</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Patients Section */}
      <section className="rounded-lg bg-white p-6 shadow-sm">
        {error && (
          <Alert className="mb-4 bg-amber-50 border-amber-200">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <Tabs defaultValue="all">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <TabsList className="bg-gray-100">
              <TabsTrigger value="all" className="data-[state=active]:bg-teal-600 data-[state=active]:text-white">
                All Patients
              </TabsTrigger>
              <TabsTrigger value="recent" className="data-[state=active]:bg-teal-600 data-[state=active]:text-white">
                Recent Patients
                {patientCounts.new > 0 && (
                  <span className="ml-2 bg-teal-100 text-teal-800 text-xs px-2 py-1 rounded-full">
                    {patientCounts.new}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            <div className="flex gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Search patients..."
                  className="pl-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" onClick={fetchPatients} disabled={isLoading}>
                Refresh
              </Button>
            </div>
          </div>

          <TabsContent value="all" className="mt-6">
            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <th className="px-6 py-3">Patient</th>
                      <th className="px-6 py-3">ID</th>
                      <th className="px-6 py-3">Age</th>
                      <th className="px-6 py-3">Gender</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {isLoading ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                          Loading patients...
                        </td>
                      </tr>
                    ) : filteredPatients.length > 0 ? (
                      filteredPatients.map((patient) => (
                        <tr
                          key={patient.id || patient.patient_id}
                          className="bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => router.push(`/dashboard/patients/${patient.patient_id || patient.id}`)}
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage
                                  src={getImageUrl(patient) || "/placeholder.svg"}
                                  alt={getPatientDisplayName(patient)}
                                  onError={(e) => {
                                    console.log("Failed to load patient image, using placeholder")
                                    e.currentTarget.src = "/placeholder.svg?height=40&width=40&text=No+Image"
                                  }}
                                />
                                <AvatarFallback className="bg-teal-100 text-teal-700">
                                  {getPatientDisplayName(patient).charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="font-medium">{getPatientDisplayName(patient)}</span>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            {patient.patient_id || patient.id}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">{patient.age || "N/A"}</td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            {patient.gender || "N/A"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                          No patients found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="recent" className="mt-6">
            <div className="rounded-md border">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <th className="px-6 py-3">Patient</th>
                      <th className="px-6 py-3">ID</th>
                      <th className="px-6 py-3">Age</th>
                      <th className="px-6 py-3">Gender</th>
                      <th className="px-6 py-3">Registration Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {isLoading ? (
                      <tr>
                        <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                          Loading patients...
                        </td>
                      </tr>
                    ) : recentPatients.length > 0 ? (
                      recentPatients.map((patient) => (
                        <tr
                          key={patient.id || patient.patient_id}
                          className="bg-white hover:bg-gray-50 cursor-pointer transition-colors"
                          onClick={() => router.push(`/dashboard/patients/${patient.patient_id || patient.id}`)}
                        >
                          <td className="whitespace-nowrap px-6 py-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-10 w-10">
                                <AvatarImage
                                  src={getImageUrl(patient) || "/placeholder.svg"}
                                  alt={getPatientDisplayName(patient)}
                                  onError={(e) => {
                                    console.log("Failed to load patient image, using placeholder")
                                    e.currentTarget.src = "/placeholder.svg?height=40&width=40&text=No+Image"
                                  }}
                                />
                                <AvatarFallback className="bg-teal-100 text-teal-700">
                                  {getPatientDisplayName(patient).charAt(0).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <span className="font-medium">{getPatientDisplayName(patient)}</span>
                                <div className="text-xs text-green-600">Registered today</div>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            {patient.patient_id || patient.id}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">{patient.age || "N/A"}</td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            {patient.gender || "N/A"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                            <div>
                              <div className="font-medium">
                                {patient.registration_date
                                  ? new Date(patient.registration_date).toLocaleDateString()
                                  : "Today"}
                              </div>
                              <div className="text-xs text-gray-400">
                                {patient.registration_date
                                  ? new Date(patient.registration_date).toLocaleTimeString([], {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })
                                  : ""}
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                          <div className="flex flex-col items-center justify-center py-8">
                            <UserPlus className="h-12 w-12 text-gray-300 mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No patients registered today</h3>
                            <p className="text-sm text-gray-500">New patient registrations will appear here.</p>
                          </div>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </section>
    </div>
  )
}
