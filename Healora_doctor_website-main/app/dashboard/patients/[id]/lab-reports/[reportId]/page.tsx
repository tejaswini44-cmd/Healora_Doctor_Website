"use client"

import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, Printer } from "lucide-react"
import { useRef } from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

// Sample lab report data
const labReportsData = {
  "LAB-001": {
    id: "LAB-001",
    name: "Complete Blood Count",
    date: "2023-04-10",
    patientId: "PT-001",
    patientName: "James Wilson",
    doctor: "Dr. Sarah Johnson",
    status: "Completed",
    results: [
      { test: "White Blood Cell Count", value: "7.5", unit: "x10^9/L", reference: "4.0-11.0" },
      { test: "Red Blood Cell Count", value: "5.2", unit: "x10^12/L", reference: "4.5-5.9" },
      { test: "Hemoglobin", value: "15.1", unit: "g/dL", reference: "13.5-17.5" },
      { test: "Hematocrit", value: "45", unit: "%", reference: "41-50" },
      { test: "Platelet Count", value: "250", unit: "x10^9/L", reference: "150-450" },
    ],
    notes: "Results within normal range. No significant abnormalities detected.",
  },
  "LAB-002": {
    id: "LAB-002",
    name: "Lipid Panel",
    date: "2023-04-10",
    patientId: "PT-001",
    patientName: "James Wilson",
    doctor: "Dr. Sarah Johnson",
    status: "Completed",
    results: [
      { test: "Total Cholesterol", value: "210", unit: "mg/dL", reference: "<200", flag: "H" },
      { test: "HDL Cholesterol", value: "45", unit: "mg/dL", reference: ">40" },
      { test: "LDL Cholesterol", value: "130", unit: "mg/dL", reference: "<100", flag: "H" },
      { test: "Triglycerides", value: "175", unit: "mg/dL", reference: "<150", flag: "H" },
    ],
    notes: "Elevated cholesterol and triglyceride levels. Recommend dietary changes and follow-up in 3 months.",
  },
  "LAB-003": {
    id: "LAB-003",
    name: "Comprehensive Metabolic Panel",
    date: "2023-04-10",
    patientId: "PT-001",
    patientName: "James Wilson",
    doctor: "Dr. Sarah Johnson",
    status: "Pending",
    results: [],
    notes: "",
  },
}

export default function LabReportPage() {
  const params = useParams()
  const router = useRouter()
  const reportId = params.reportId as string
  const reportRef = useRef<HTMLDivElement>(null)

  const reportData = labReportsData[reportId as keyof typeof labReportsData]

  if (!reportData) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh]">
        <h1 className="text-2xl font-bold mb-2 text-blue-800">Lab Report Not Found</h1>
        <p className="text-gray-500 mb-4">The requested lab report could not be found.</p>
        <Button onClick={() => router.back()} className="bg-blue-600 hover:bg-blue-700">
          Go Back
        </Button>
      </div>
    )
  }

  const handlePrint = async () => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"
      const token = localStorage.getItem("token")

      if (!token) {
        console.error("No authentication token found")
        router.push("/")
        return
      }

      // If file exists, open it in a new window for printing
      if (reportData.file_path) {
        const fileUrl = `${apiUrl}/uploads/lab-reports/${reportData.file_name}`
        window.open(fileUrl, "_blank")
      } else {
        // Fallback to printing the HTML content
        const printContent = reportRef.current?.innerHTML
        const originalContent = document.body.innerHTML

        if (printContent) {
          document.body.innerHTML = `
            <div style="padding: 20px;">
              <div style="text-align: center; margin-bottom: 20px;">
                <h1 style="margin-bottom: 5px; color: #1e40af;">${reportData.name}</h1>
                <p>Report ID: ${reportData.id} | Date: ${new Date(reportData.date).toLocaleDateString()}</p>
              </div>
              ${printContent}
            </div>
          `

          window.print()
          document.body.innerHTML = originalContent
          window.location.reload()
        }
      }
    } catch (error) {
      console.error("Error printing lab report:", error)
    }
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" asChild className="mb-4">
        <div onClick={() => router.back()} className="flex cursor-pointer items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Patient</span>
        </div>
      </Button>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-blue-800">{reportData.name}</h1>
        <Button onClick={handlePrint} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700">
          <Printer className="h-4 w-4" />
          Print Report
        </Button>
      </div>

      <div ref={reportRef}>
        {/* Report Header */}
        <Card className="mb-6 shadow-sm border-blue-100">
          <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-t-lg">
            <CardTitle className="text-blue-800">Report Information</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-sm font-medium text-blue-700">Patient</p>
                <p className="bg-blue-50 p-2 rounded-md border border-blue-100">
                  {reportData.patientName} ({reportData.patientId})
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-blue-700">Report ID</p>
                <p className="bg-blue-50 p-2 rounded-md border border-blue-100">{reportData.id}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-blue-700">Date</p>
                <p className="bg-blue-50 p-2 rounded-md border border-blue-100">
                  {new Date(reportData.date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-blue-700">Ordering Physician</p>
                <p className="bg-blue-50 p-2 rounded-md border border-blue-100">{reportData.doctor}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-blue-700">Status</p>
                <Badge
                  variant={reportData.status === "Completed" ? "outline" : "secondary"}
                  className={reportData.status === "Completed" ? "border-blue-200 text-blue-700" : ""}
                >
                  {reportData.status}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Report Results */}
        {reportData.status === "Completed" && (
          <Card className="mb-6 shadow-sm border-blue-100">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-t-lg">
              <CardTitle className="text-blue-800">Test Results</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b text-left text-sm font-medium bg-blue-50">
                      <th className="px-4 py-2 text-blue-700">Test</th>
                      <th className="px-4 py-2 text-blue-700">Result</th>
                      <th className="px-4 py-2 text-blue-700">Unit</th>
                      <th className="px-4 py-2 text-blue-700">Reference Range</th>
                      <th className="px-4 py-2 text-blue-700">Flag</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.results.map((result, index) => (
                      <tr key={index} className="border-b hover:bg-blue-50 transition-colors">
                        <td className="px-4 py-3 font-medium text-blue-800">{result.test}</td>
                        <td className="px-4 py-3">{result.value}</td>
                        <td className="px-4 py-3">{result.unit}</td>
                        <td className="px-4 py-3">{result.reference}</td>
                        <td className="px-4 py-3">
                          {result.flag && (
                            <Badge variant={result.flag === "H" ? "destructive" : "default"}>{result.flag}</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Notes */}
        {reportData.notes && (
          <Card className="shadow-sm border-blue-100">
            <CardHeader className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-t-lg">
              <CardTitle className="text-blue-800">Notes</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <p className="bg-blue-50 p-4 rounded-md border border-blue-100">{reportData.notes}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
