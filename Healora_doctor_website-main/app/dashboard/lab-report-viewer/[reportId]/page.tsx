"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Download, ZoomIn, ZoomOut, RotateCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface LabReport {
  id: string
  patient_id: string
  report_name: string
  report_type: string
  created_at: string
}

export default function LabReportViewerPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [labReport, setLabReport] = useState<LabReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [zoom, setZoom] = useState(100)
  const [rotation, setRotation] = useState(0)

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
      const downloadUrl = `/api/lab-reports/${reportId}/view`
      const link = document.createElement("a")
      link.href = downloadUrl
      link.download = labReport.report_name
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 25, 300))
  }

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 25, 25))
  }

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-blue-600">Loading lab report...</p>
        </div>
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

  const reportUrl = `/api/lab-reports/${reportId}/view`
  const isImage = labReport.report_type?.startsWith("image/")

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
                <h1 className="text-xl font-semibold text-gray-900">{labReport.report_name}</h1>
                <p className="text-sm text-gray-500">
                  Uploaded on {new Date(labReport.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isImage && (
                <>
                  <Button variant="outline" size="sm" onClick={handleZoomOut}>
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-gray-600 min-w-[60px] text-center">{zoom}%</span>
                  <Button variant="outline" size="sm" onClick={handleZoomIn}>
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleRotate}>
                    <RotateCw className="h-4 w-4" />
                  </Button>
                </>
              )}
              <Button onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* File Viewer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {isImage ? (
            <div className="p-4 flex justify-center">
              <img
                src={reportUrl || "/placeholder.svg"}
                alt={labReport.report_name}
                className="max-w-full h-auto"
                style={{
                  transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                  transformOrigin: "center",
                  transition: "transform 0.2s ease-in-out",
                }}
                onError={() => setError("Failed to load image")}
              />
            </div>
          ) : (
            <iframe
              src={reportUrl}
              className="w-full h-screen"
              title={labReport.report_name}
              onError={() => setError("Failed to load PDF")}
            />
          )}
        </div>
      </div>
    </div>
  )
}
