"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Download } from "lucide-react"

interface LabReport {
  id: string
  patient_id: string
  file_name: string
  file_path: string
  created_at: string
}

export default function LabReportViewPage() {
  const params = useParams()
  const router = useRouter()
  const [labReport, setLabReport] = useState<LabReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const reportId = params.reportId as string

  useEffect(() => {
    fetchLabReport()
  }, [reportId])

  const fetchLabReport = async () => {
    try {
      const response = await fetch(`/api/lab-reports/${reportId}`)
      if (!response.ok) {
        throw new Error("Failed to fetch lab report")
      }
      const data = await response.json()
      setLabReport(data.data)
    } catch (error) {
      console.error("Error fetching lab report:", error)
      setError("Failed to load lab report")
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (labReport) {
      const fileUrl = `/api/files/${labReport.file_path}`
      const link = document.createElement("a")
      link.href = fileUrl
      link.download = labReport.file_name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading lab report...</div>
      </div>
    )
  }

  if (error || !labReport) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="text-lg text-red-600 mb-4">{error || "Lab report not found"}</div>
        <Button onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go Back
        </Button>
      </div>
    )
  }

  const fileUrl = `/api/files/${labReport.file_path}`
  const isImage = labReport.file_name.match(/\.(jpg|jpeg|png|gif)$/i)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">{labReport.file_name}</h1>
                <p className="text-sm text-gray-500">
                  Uploaded on {new Date(labReport.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            <Button onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>
        </div>
      </div>

      {/* File Viewer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {isImage ? (
            <div className="p-4">
              <img
                src={fileUrl || "/placeholder.svg"}
                alt={labReport.file_name}
                className="max-w-full h-auto mx-auto"
                onError={() => setError("Failed to load image")}
              />
            </div>
          ) : (
            <iframe
              src={fileUrl}
              className="w-full h-screen"
              title={labReport.file_name}
              onError={() => setError("Failed to load PDF")}
            />
          )}
        </div>
      </div>
    </div>
  )
}
