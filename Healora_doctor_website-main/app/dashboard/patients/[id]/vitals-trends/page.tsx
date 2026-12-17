"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft, Activity, Heart, Thermometer, Calendar, Weight, AlertCircle } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"

// Enhanced Line Chart Component
const LineChart = ({ data, dataKey, color, title, unit }: any) => {
  console.log(`Rendering ${title} chart with data:`, data)

  if (!data || data.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="h-12 w-12 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
            <Activity className="h-6 w-6 text-gray-400" />
          </div>
          <p className="text-lg font-medium">No {title} Data</p>
          <p className="text-sm text-gray-400">Data will appear when vitals are recorded</p>
        </div>
      </div>
    )
  }

  // Filter and prepare data - more lenient filtering with proper ID sorting
  const chartData = data
    .filter((item: any) => {
      const value = item[dataKey]
      return value && value !== "N/A" && value !== null && value !== "" && !isNaN(Number.parseFloat(value))
    })
    .map((item: any, index: number) => ({
      ...item,
      index,
      value: Number.parseFloat(item[dataKey]) || 0,
      date: item.recorded_at || item.id, // Use ID as fallback for ordering
      sortId: Number.parseInt(item.id) || 0, // Ensure ID is numeric for proper sorting
    }))
    .sort((a: any, b: any) => {
      // Sort by ID in ascending order (1, 2, 3, etc.)
      return a.sortId - b.sortId
    })
    .slice(-15) // Show last 15 readings

  console.log(`${title} filtered data:`, chartData)

  if (chartData.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="h-12 w-12 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
            <AlertCircle className="h-6 w-6 text-gray-400" />
          </div>
          <p className="text-lg font-medium">No Valid {title} Data</p>
          <p className="text-sm text-gray-400">
            Found {data.length} records but no valid {dataKey} values
          </p>
        </div>
      </div>
    )
  }

  const maxValue = Math.max(...chartData.map((d: any) => d.value))
  const minValue = Math.min(...chartData.map((d: any) => d.value))
  const range = maxValue - minValue || 1
  const padding = range * 0.1 // Add 10% padding

  return (
    <div className="h-80 p-6">
      <div className="relative h-full">
        {/* Y-axis labels */}
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 font-medium">
          <span>{(maxValue + padding).toFixed(1)}</span>
          <span>{((maxValue + minValue) / 2).toFixed(1)}</span>
          <span>{(minValue - padding).toFixed(1)}</span>
        </div>

        {/* Chart area */}
        <div className="ml-16 h-full relative">
          <svg className="w-full h-full" viewBox="0 0 500 300">
            {/* Grid lines */}
            <defs>
              <pattern id={`grid-${dataKey}`} width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#f0f0f0" strokeWidth="1" />
              </pattern>
              <linearGradient id={`gradient-${dataKey}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.3 }} />
                <stop offset="100%" style={{ stopColor: color, stopOpacity: 0.05 }} />
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill={`url(#grid-${dataKey})`} />

            {/* Area under curve */}
            {chartData.length > 1 && (
              <polygon
                fill={`url(#gradient-${dataKey})`}
                points={`0,290 ${chartData
                  .map((d: any, i: number) => {
                    const x = (i / (chartData.length - 1)) * 480 + 10
                    const y = 280 - ((d.value - (minValue - padding)) / (range + 2 * padding)) * 260
                    return `${x},${y}`
                  })
                  .join(" ")} 500,290`}
              />
            )}

            {/* Data line */}
            {chartData.length > 1 && (
              <polyline
                fill="none"
                stroke={color}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartData
                  .map((d: any, i: number) => {
                    const x = (i / (chartData.length - 1)) * 480 + 10
                    const y = 280 - ((d.value - (minValue - padding)) / (range + 2 * padding)) * 260
                    return `${x},${y}`
                  })
                  .join(" ")}
              />
            )}

            {/* Data points */}
            {chartData.map((d: any, i: number) => {
              const x = (i / Math.max(chartData.length - 1, 1)) * 480 + 10
              const y = 280 - ((d.value - (minValue - padding)) / (range + 2 * padding)) * 260
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="5" fill={color} stroke="white" strokeWidth="3" />
                  <circle cx={x} cy={y} r="8" fill={color} fillOpacity="0.2" />
                  <text
                    x={x}
                    y={y - 15}
                    textAnchor="middle"
                    className="text-xs font-semibold"
                    fill={color}
                    fontSize="11"
                  >
                    {d.value}
                    {unit}
                  </text>
                </g>
              )
            })}
          </svg>

          {/* X-axis labels */}
          <div className="flex justify-between mt-4 text-xs text-gray-500">
            {chartData.map((d: any, i: number) => (
              <span key={i} className="transform -rotate-45 origin-top-left font-medium">
                {d.date && !isNaN(Date.parse(d.date))
                  ? new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                  : `#${d.sortId}`}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Enhanced Blood Pressure Chart Component
const BloodPressureChart = ({ data }: any) => {
  console.log("Rendering Blood Pressure chart with data:", data)

  if (!data || data.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="h-12 w-12 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
            <Heart className="h-6 w-6 text-red-400" />
          </div>
          <p className="text-lg font-medium">No Blood Pressure Data</p>
          <p className="text-sm text-gray-400">Blood pressure readings will appear here</p>
        </div>
      </div>
    )
  }

  const chartData = data
    .filter((item: any) => item.blood_pressure && item.blood_pressure !== "N/A" && item.blood_pressure.includes("/"))
    .map((item: any, index: number) => {
      const bp = item.blood_pressure.split("/")
      return {
        ...item,
        index,
        systolic: Number.parseInt(bp[0]) || 0,
        diastolic: Number.parseInt(bp[1]) || 0,
        date: item.recorded_at || item.id,
        sortId: Number.parseInt(item.id) || 0, // Ensure ID is numeric for proper sorting
      }
    })
    .filter((item: any) => item.systolic > 0 && item.diastolic > 0)
    .sort((a: any, b: any) => {
      // Sort by ID in ascending order (1, 2, 3, etc.)
      return a.sortId - b.sortId
    })
    .slice(-15)

  console.log("Blood Pressure filtered data:", chartData)

  if (chartData.length === 0) {
    return (
      <div className="h-80 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="h-12 w-12 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
            <AlertCircle className="h-6 w-6 text-red-400" />
          </div>
          <p className="text-lg font-medium">No Valid Blood Pressure Data</p>
          <p className="text-sm text-gray-400">Found {data.length} records but no valid BP readings</p>
        </div>
      </div>
    )
  }

  const maxSystolic = Math.max(...chartData.map((d: any) => d.systolic))
  const minDiastolic = Math.min(...chartData.map((d: any) => d.diastolic))
  const maxValue = Math.max(maxSystolic, 180)
  const minValue = Math.min(minDiastolic, 60)
  const range = maxValue - minValue
  const padding = range * 0.1

  return (
    <div className="h-80 p-6">
      <div className="relative h-full">
        <div className="absolute left-0 top-0 h-full flex flex-col justify-between text-xs text-gray-500 font-medium">
          <span>{Math.round(maxValue + padding)}</span>
          <span>{Math.round((maxValue + minValue) / 2)}</span>
          <span>{Math.round(minValue - padding)}</span>
        </div>

        <div className="ml-16 h-full relative">
          <svg className="w-full h-full" viewBox="0 0 500 300">
            <defs>
              <pattern id="grid-bp" width="50" height="50" patternUnits="userSpaceOnUse">
                <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#f0f0f0" strokeWidth="1" />
              </pattern>
              <linearGradient id="gradient-systolic" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style={{ stopColor: "#ef4444", stopOpacity: 0.3 }} />
                <stop offset="100%" style={{ stopColor: "#ef4444", stopOpacity: 0.05 }} />
              </linearGradient>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-bp)" />

            {/* Systolic area */}
            {chartData.length > 1 && (
              <polygon
                fill="url(#gradient-systolic)"
                points={`0,290 ${chartData
                  .map((d: any, i: number) => {
                    const x = (i / (chartData.length - 1)) * 480 + 10
                    const y = 280 - ((d.systolic - (minValue - padding)) / (range + 2 * padding)) * 260
                    return `${x},${y}`
                  })
                  .join(" ")} 500,290`}
              />
            )}

            {/* Systolic line */}
            {chartData.length > 1 && (
              <polyline
                fill="none"
                stroke="#ef4444"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={chartData
                  .map((d: any, i: number) => {
                    const x = (i / (chartData.length - 1)) * 480 + 10
                    const y = 280 - ((d.systolic - (minValue - padding)) / (range + 2 * padding)) * 260
                    return `${x},${y}`
                  })
                  .join(" ")}
              />
            )}

            {/* Diastolic line */}
            {chartData.length > 1 && (
              <polyline
                fill="none"
                stroke="#dc2626"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="8,4"
                points={chartData
                  .map((d: any, i: number) => {
                    const x = (i / (chartData.length - 1)) * 480 + 10
                    const y = 280 - ((d.diastolic - (minValue - padding)) / (range + 2 * padding)) * 260
                    return `${x},${y}`
                  })
                  .join(" ")}
              />
            )}

            {/* Data points */}
            {chartData.map((d: any, i: number) => {
              const x = (i / Math.max(chartData.length - 1, 1)) * 480 + 10
              const ySystolic = 280 - ((d.systolic - (minValue - padding)) / (range + 2 * padding)) * 260
              const yDiastolic = 280 - ((d.diastolic - (minValue - padding)) / (range + 2 * padding)) * 260
              return (
                <g key={i}>
                  <circle cx={x} cy={ySystolic} r="5" fill="#ef4444" stroke="white" strokeWidth="3" />
                  <circle cx={x} cy={yDiastolic} r="4" fill="#dc2626" stroke="white" strokeWidth="2" />
                  <text
                    x={x}
                    y={ySystolic - 15}
                    textAnchor="middle"
                    className="text-xs font-semibold fill-red-600"
                    fontSize="10"
                  >
                    {d.systolic}
                  </text>
                  <text
                    x={x}
                    y={yDiastolic + 20}
                    textAnchor="middle"
                    className="text-xs font-semibold fill-red-700"
                    fontSize="10"
                  >
                    {d.diastolic}
                  </text>
                </g>
              )
            })}
          </svg>

          <div className="flex justify-between mt-4 text-xs text-gray-500">
            {chartData.map((d: any, i: number) => (
              <span key={i} className="transform -rotate-45 origin-top-left font-medium">
                {d.date && !isNaN(Date.parse(d.date))
                  ? new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
                  : `#${d.sortId}`}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-6 mt-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-red-500 rounded"></div>
          <span className="font-medium">Systolic</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-red-600 rounded border-dashed border-t-2"></div>
          <span className="font-medium">Diastolic</span>
        </div>
      </div>
    </div>
  )
}

export default function VitalsTrendsPage() {
  const params = useParams()
  const { toast } = useToast()
  const patientId = params.id as string
  const [vitalsHistory, setVitalsHistory] = useState<any[]>([])
  const [patientData, setPatientData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [debugInfo, setDebugInfo] = useState<any>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
        const timestamp = Date.now()

        // Fetch patient data
        const patientResponse = await fetch(`${apiUrl}/patients/${patientId}?t=${timestamp}`)
        if (patientResponse.ok) {
          const patientResult = await patientResponse.json()
          setPatientData(patientResult.data || patientResult)
        }

        // Debug vitals data first
        const debugResponse = await fetch(`${apiUrl}/debug/check-vitals-data/${patientId}?t=${timestamp}`)
        if (debugResponse.ok) {
          const debugResult = await debugResponse.json()
          setDebugInfo(debugResult)
          console.log("Debug info:", debugResult)
        }

        // Fetch vitals history
        const vitalsResponse = await fetch(`${apiUrl}/vitals/patient/${patientId}/history?t=${timestamp}`)
        console.log("Vitals response status:", vitalsResponse.status)

        if (vitalsResponse.ok) {
          const vitalsResult = await vitalsResponse.json()
          console.log("Vitals API response:", vitalsResult)
          if (vitalsResult.success) {
            // Sort vitals history by ID in ascending order (1, 2, 3, etc.)
            const sortedVitals = (vitalsResult.data || []).sort((a: any, b: any) => {
              const idA = Number.parseInt(a.id) || 0
              const idB = Number.parseInt(b.id) || 0
              return idA - idB
            })
            setVitalsHistory(sortedVitals)
          }
        } else {
          const errorText = await vitalsResponse.text()
          console.error("Vitals API error:", errorText)
          toast({
            title: "API Error",
            description: "Failed to fetch vitals data from server",
            variant: "destructive",
          })
        }
      } catch (error) {
        console.error("Error fetching data:", error)
        toast({
          title: "Error",
          description: "Failed to load vitals data",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    if (patientId) {
      fetchData()
    }
  }, [patientId, toast])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-blue-600">Loading vitals trends...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" asChild>
            <Link href={`/dashboard/patients/${patientId}`} className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Patient</span>
            </Link>
          </Button>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Vitals Trends
          </h1>
        </div>
        <div className="text-sm text-gray-600 bg-white px-4 py-2 rounded-full shadow-sm border">
          Patient: <span className="font-semibold">{patientData?.name}</span> ({patientData?.patient_id || patientId})
        </div>
      </div>

      {/* Debug Info */}
      {debugInfo && (
        <Card className="mb-6 border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="text-yellow-800">Debug Information</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p>
                  <strong>Patient ID:</strong> {debugInfo.patientId}
                </p>
                <p>
                  <strong>Actual Patient ID:</strong> {debugInfo.actualPatientId}
                </p>
                <p>
                  <strong>Vitals Count:</strong> {debugInfo.vitalsCount}
                </p>
                <p>
                  <strong>Visits Count:</strong> {debugInfo.visitsCount}
                </p>
              </div>
              <div>
                <p>
                  <strong>Vitals History Length:</strong> {vitalsHistory.length}
                </p>
                <p>
                  <strong>Available Columns:</strong> {debugInfo.vitalsColumns?.join(", ")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Blood Pressure Chart */}
        <Card className="shadow-xl border-0">
          <CardHeader className="bg-gradient-to-r from-red-500 to-red-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-3 text-xl">
              <Heart className="h-6 w-6" />
              Blood Pressure Trends
            </CardTitle>
            <CardDescription className="text-red-100">Systolic and Diastolic pressure over time</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <BloodPressureChart data={vitalsHistory} />
          </CardContent>
        </Card>

        {/* Heart Rate Chart */}
        <Card className="shadow-xl border-0">
          <CardHeader className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-3 text-xl">
              <Activity className="h-6 w-6" />
              Heart Rate Trends
            </CardTitle>
            <CardDescription className="text-green-100">Heart rate measurements over time</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <LineChart data={vitalsHistory} dataKey="heart_rate" color="#22c55e" title="Heart Rate" unit=" bpm" />
          </CardContent>
        </Card>

        {/* Temperature Chart */}
        <Card className="shadow-xl border-0">
          <CardHeader className="bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-3 text-xl">
              <Thermometer className="h-6 w-6" />
              Temperature Trends
            </CardTitle>
            <CardDescription className="text-orange-100">Body temperature measurements over time</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <LineChart data={vitalsHistory} dataKey="temperature" color="#f97316" title="Temperature" unit="°F" />
          </CardContent>
        </Card>

        {/* Weight Chart */}
        <Card className="shadow-xl border-0">
          <CardHeader className="bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-3 text-xl">
              <Weight className="h-6 w-6" />
              Weight Trends
            </CardTitle>
            <CardDescription className="text-purple-100">Weight measurements over time</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <LineChart data={vitalsHistory} dataKey="weight" color="#a855f7" title="Weight" unit=" kg" />
          </CardContent>
        </Card>
      </div>

      {/* Raw Data Display for Debugging */}
      {vitalsHistory.length > 0 && (
        <Card className="shadow-xl border-0">
          <CardHeader className="bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-t-lg">
            <CardTitle className="flex items-center gap-3 text-xl">
              <Calendar className="h-6 w-6" />
              Vitals History ({vitalsHistory.length} records)
            </CardTitle>
            <CardDescription className="text-blue-100">Complete history of vital signs measurements</CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Blood Pressure</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Heart Rate</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Temperature</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Weight</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {vitalsHistory.slice(0, 10).map((vital, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-900">{vital.id}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {vital.recorded_at ? new Date(vital.recorded_at).toLocaleDateString() : "N/A"}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">{vital.blood_pressure || "N/A"}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{vital.heart_rate || "N/A"}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{vital.temperature || "N/A"}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{vital.weight || "N/A"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
