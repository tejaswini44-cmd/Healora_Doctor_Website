"use client"

import { useState, useEffect } from "react"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Eye, Download, FileText, Calendar } from "lucide-react"

interface LabReport {
  id: string
  patient_id: string
  file_name: string
  file_path: string
  created_at: string
}

export default function PatientLabReportsPage() {
  const params = useParams()
  const [labReports, setLabReports] = useState<LabReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const patientId = params.id as string

  useEffect(() => {
    fetchLabReports()
  }, [patientId])

  const fetchLabReports = async () => {
    try {
      const response = await fetch(`/api/lab-reports/patient/${patientId}`)
      if (!response.ok) {
        throw new Error("Failed to fetch lab reports")
      }
      const data = await response.json()
      setLabReports(data.data || [])
    } catch (error) {
      console.error("Error fetching lab reports:", error)
      setError("Failed to load lab reports")
    } finally {
      setLoading(false)
    }
  }

  const handleView = (report: LabReport) => {
    // Navigate to the dedicated PDF viewer page
    window.open(`/dashboard/lab-reports/view/${report.id}`, "_blank")
  }

  const handleDownload = (report: LabReport) => {
    // Use the file serving API to download
    const fileUrl = `/api/files/${report.file_path.replace(/^\//, "")}`
    const link = document.createElement("a")
    link.href = fileUrl
    link.download = report.file_name
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Loading lab reports...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center text-red-600">{error}</div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Lab Reports</h1>
        <p className="text-gray-600 mt-2">Patient ID: {patientId}</p>
      </div>

      {labReports.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No lab reports found for this patient.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {labReports.map((report) => (
            <Card key={report.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-teal-600" />
                    <span>{report.file_name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleView(report)}>
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDownload(report)}>
                      <Download className="h-4 w-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Uploaded: {new Date(report.created_at).toLocaleDateString()}</span>
                  </div>
                  <div>
                    <span>File Path: {report.file_path}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
