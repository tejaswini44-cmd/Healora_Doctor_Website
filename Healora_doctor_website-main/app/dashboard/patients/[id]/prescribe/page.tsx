"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Plus, Trash2, Save, Printer, AlertTriangle, Eye } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Medication {
  id?: number
  name: string
  dosage: string
  frequency: string
  duration: string
  notes: string
}

export default function PrescribePage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { toast } = useToast()
  const patientId = params.id as string
  const visitDate = searchParams.get("visitDate") || new Date().toISOString().split("T")[0]

  const [patient, setPatient] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [apiWarnings, setApiWarnings] = useState<string[]>([])
  const [medications, setMedications] = useState<Medication[]>([
    {
      name: "",
      dosage: "",
      frequency: "",
      duration: "",
      notes: "",
    },
  ])
  const [prescriptionId, setPrescriptionId] = useState<number | null>(null)
  const [numericId, setNumericId] = useState<number | null>(null)
  const [existingVisit, setExistingVisit] = useState<any>(null)
  const [prescriptionSaved, setPrescriptionSaved] = useState(false)
  const [diagnosis, setDiagnosis] = useState("")

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        setLoading(true)
        setError(null)
        const warnings: string[] = []

        try {
          // Get the API URL from environment variables or use default
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
          console.log(`Fetching patient data from: ${apiUrl}/patients/${patientId}`)

          const response = await fetch(`${apiUrl}/patients/${patientId}`)
          console.log(`Patient API response status: ${response.status}`)

          if (response.ok) {
            const data = await response.json()
            console.log("Patient data received:", data)

            // Handle different response formats
            const patientData = data.data || data
            setPatient(patientData)

            // Store the numeric ID for database operations
            if (patientData.id) {
              setNumericId(patientData.id)
            } else if (typeof patientId === "string" && patientId.startsWith("PAT")) {
              // Convert PAT000001 to numeric ID
              const numericPart = patientId.replace("PAT", "").replace(/^0+/, "") || "1"
              setNumericId(Number.parseInt(numericPart))
            }
          } else {
            const errorData = await response.text()
            console.warn(`Patient data not found: ${response.status} ${response.statusText}`)
            console.warn("Error response:", errorData)

            let errorMessage = `Patient API returned ${response.status}: ${response.statusText}`
            try {
              const parsedError = JSON.parse(errorData)
              if (parsedError.message) {
                errorMessage = parsedError.message
              }
            } catch (parseError) {
              // Use the original error message
            }

            warnings.push(errorMessage)

            // Create a minimal patient object with the ID we have
            setPatient({
              name: "Unknown Patient",
              patient_id: patientId,
              id:
                typeof patientId === "string" && patientId.startsWith("PAT")
                  ? Number.parseInt(patientId.replace("PAT", "").replace(/^0+/, "") || "1")
                  : patientId,
            })
          }
        } catch (patientError) {
          console.error("Error fetching patient data:", patientError)
          const errorMessage = patientError instanceof Error ? patientError.message : "Unknown error"
          warnings.push(`Failed to fetch patient data: ${errorMessage}`)

          // Create a minimal patient object with the ID we have
          setPatient({
            name: "Unknown Patient",
            patient_id: patientId,
            id:
              typeof patientId === "string" && patientId.startsWith("PAT")
                ? Number.parseInt(patientId.replace("PAT", "").replace(/^0+/, "") || "1")
                : patientId,
          })
        }

        // If we have a visit date, try to fetch visit data to pre-fill diagnosis
        if (visitDate) {
          try {
            // Add cache-busting timestamp
            const timestamp = new Date().getTime()
            const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
            console.log(
              `Fetching visit data from: ${apiUrl}/visits/patient/${patientId}/date/${visitDate}?t=${timestamp}`,
            )

            const visitResponse = await fetch(`${apiUrl}/visits/patient/${patientId}/date/${visitDate}?t=${timestamp}`)
            console.log(`Visit API response status: ${visitResponse.status}`)

            if (visitResponse.ok) {
              const visitData = await visitResponse.json()
              const visitInfo = visitData.data || visitData
              setExistingVisit(visitInfo)

              // Check if there are existing prescriptions
              if (visitInfo.prescriptions && visitInfo.prescriptions.length > 0) {
                const latestPrescription = visitInfo.prescriptions[visitInfo.prescriptions.length - 1]
                setPrescriptionId(latestPrescription.id)

                if (latestPrescription.medications && latestPrescription.medications.length > 0) {
                  setMedications(
                    latestPrescription.medications.map((med: any) => ({
                      id: med.id,
                      name: med.name || "",
                      dosage: med.dosage || "",
                      frequency: med.frequency || "",
                      duration: med.duration || "",
                      notes: med.notes || "",
                    })),
                  )
                }
              }

              // Set diagnosis from visit data
              // if (visitInfo.diagnosis && visitInfo.diagnosis.trim() && visitInfo.diagnosis !== "Tuberculosis") {
              //   setDiagnosis(visitInfo.diagnosis)
              // }
            } else if (visitResponse.status !== 404) {
              console.warn(`Visit data not found: ${visitResponse.status} ${visitResponse.statusText}`)
              warnings.push(`Visit API returned ${visitResponse.status}: ${visitResponse.statusText}`)
            } else {
              console.log("No existing visit found for this date, will create a new one")
              warnings.push("No existing visit found for this date, will create a new one")
            }
          } catch (visitError) {
            console.error("Error fetching visit data:", visitError)
            warnings.push(
              `Failed to fetch visit data: ${visitError instanceof Error ? visitError.message : "Unknown error"}`,
            )
            // Continue without visit data
          }
        }

        setApiWarnings(warnings)
      } catch (error: any) {
        console.error("Error in initialization:", error)
        setError("Failed to initialize prescription form")
      } finally {
        setLoading(false)
      }
    }

    if (patientId) {
      fetchPatientData()
    }
  }, [patientId, visitDate])

  const handleAddMedication = () => {
    setMedications([...medications, { name: "", dosage: "", frequency: "", duration: "", notes: "" }])
  }

  const handleRemoveMedication = (index: number) => {
    const updatedMedications = [...medications]
    updatedMedications.splice(index, 1)
    setMedications(updatedMedications)
  }

  const handleMedicationChange = (index: number, field: keyof Medication, value: string) => {
    const updatedMedications = [...medications]
    updatedMedications[index] = { ...updatedMedications[index], [field]: value }
    setMedications(updatedMedications)
  }

  const handleSave = async () => {
    try {
      setSaving(true)

      // Validate form
      if (medications.some((med) => !med.name || !med.dosage || !med.frequency || !med.duration)) {
        toast({
          title: "Validation Error",
          description: "Please fill in all required medication fields (name, dosage, frequency, duration)",
          variant: "destructive",
        })
        return
      }

      // Use the provided visit date or today's date
      const prescriptionDate = visitDate || new Date().toISOString().split("T")[0]

      // Get the API URL from environment variables or use default
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
      const url = `${apiUrl}/prescriptions`

      console.log(`Sending prescription data to: ${url}`)

      const prescriptionData = {
        patient_id: patientId,
        visit_date: prescriptionDate,
        diagnosis: diagnosis,
        medications: medications.map((med) => ({
          name: med.name,
          dosage: med.dosage,
          frequency: med.frequency,
          duration: med.duration,
          notes: med.notes,
          diagnosis: diagnosis,
          instructions: med.notes || "",
        })),
      }

      console.log("Prescription data:", prescriptionData)

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(prescriptionData),
      })

      console.log("Prescription API response status:", response.status)

      if (!response.ok) {
        const errorText = await response.text()
        console.error("Prescription API error response:", errorText)

        let errorMessage = `Failed to save prescription (HTTP ${response.status})`

        try {
          const errorData = JSON.parse(errorText)
          if (errorData.message) {
            errorMessage = errorData.message
          } else if (errorData.error) {
            errorMessage = errorData.error
          } else if (errorData.details) {
            errorMessage = errorData.details
          }
        } catch (parseError) {
          // If JSON parsing fails, check for common database errors
          if (errorText.includes("Access denied")) {
            errorMessage = "Database connection error: Please check your database credentials"
          } else if (errorText.includes("ECONNREFUSED")) {
            errorMessage = "Database connection error: Please ensure MySQL server is running"
          } else if (errorText.includes("Unknown column")) {
            errorMessage = "Database schema error: Missing required columns. Please check database setup."
          } else if (errorText.includes("Patient not found")) {
            errorMessage = "Patient not found. Please verify the patient ID and try again."
          } else {
            errorMessage = "Server error occurred while saving prescription"
          }
        }

        throw new Error(errorMessage)
      }

      const result = await response.json()
      console.log("Prescription created:", result)

      if (result && result.success) {
        if (result.data && result.data.prescriptionId) {
          setPrescriptionId(result.data.prescriptionId)
        }
        setPrescriptionSaved(true)

        toast({
          title: "Success",
          description: "Prescription saved successfully",
        })

        // Don't redirect automatically - let user choose what to do next
      } else {
        const errorMsg = result && result.message ? result.message : "Failed to save prescription"
        throw new Error(errorMsg)
      }
    } catch (error) {
      console.error("Error creating prescription:", error)

      const errorMessage = error instanceof Error ? error.message : "Failed to save prescription"

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    if (!prescriptionSaved) {
      toast({
        title: "Error",
        description: "Please save the prescription first",
        variant: "destructive",
      })
      return
    }

    // Open a new window with the prescription details for printing
    const printWindow = window.open("", "_blank")
    if (!printWindow) {
      toast({
        title: "Error",
        description: "Could not open print window. Please check your popup blocker settings.",
        variant: "destructive",
      })
      return
    }

    // Format the prescription for printing
    const formattedDate = new Date(visitDate).toLocaleDateString()

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription - ${patient?.name || "Unknown Patient"}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { display: flex; justify-content: space-between; margin-bottom: 30px; }
          .logo { font-size: 24px; font-weight: bold; color: #00a99d; }
          .patient-info { margin-bottom: 20px; }
          .prescription { margin-bottom: 30px; }
          .medications { margin-top: 20px; }
          .medication { margin-bottom: 15px; padding: 10px; border: 1px solid #eee; border-radius: 5px; }
          .footer { margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; }
          .signature { margin-top: 70px; }
          @media print {
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">HEALORA</div>
          <div>
            <h2>Prescription</h2>
            <p>Date: ${formattedDate}</p>
          </div>
        </div>
        
        <div class="patient-info">
          <h3>Patient Information</h3>
          <p>Name: ${patient?.name || "Unknown Patient"}</p>
          <p>ID: ${patient?.patient_id || patientId}</p>
        </div>
        
        <div class="prescription">
          ${
            diagnosis
              ? `
            <h3>Diagnosis</h3>
            <p>${diagnosis}</p>
          `
              : ""
          }
          
          <div class="medications">
            <h3>Medications</h3>
            ${medications
              .map(
                (med) => `
              <div class="medication">
                <p><strong>${med.name}</strong></p>
                <p>Dosage: ${med.dosage}</p>
                <p>Frequency: ${med.frequency}</p>
                <p>Duration: ${med.duration}</p>
                ${med.notes ? `<p>Notes: ${med.notes}</p>` : ""}
              </div>
            `,
              )
              .join("")}
          </div>
        </div>
        
        <div class="footer">
          <div class="signature">
            <p>Doctor's Signature: ____________________</p>
            <p>Dr. Sarah Johnson</p>
            <p>Cardiologist</p>
          </div>
        </div>
        
        <button onclick="window.print();" style="margin-top: 20px; padding: 10px 20px; background-color: #00a99d; color: white; border: none; border-radius: 5px; cursor: pointer;">
          Print Prescription
        </button>
      </body>
      </html>
    `)

    printWindow.document.close()

    // Automatically trigger print dialog
    setTimeout(() => {
      printWindow.print()
    }, 500)
  }

  const handleBack = () => {
    if (visitDate) {
      router.push(`/dashboard/patients/${patientId}/visits/${visitDate}`)
    } else {
      router.push(`/dashboard/patients/${patientId}`)
    }
  }

  const handleViewVisit = () => {
    router.push(`/dashboard/patients/${patientId}/visits/${visitDate}`)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <Button variant="outline" onClick={handleBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          <p>{error}</p>
          <Button variant="outline" onClick={() => window.location.reload()} className="mt-2">
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="container mx-auto p-4">
        {/* Back button */}
        <div className="mb-4">
          <Button variant="ghost" onClick={handleBack} className="flex items-center text-gray-600">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Button>
        </div>

        {/* API Warnings */}
        {apiWarnings.length > 0 && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-md">
            <div className="flex items-center mb-2">
              <AlertTriangle className="h-5 w-5 mr-2" />
              <h3 className="font-medium">API Connection Issues</h3>
            </div>
            <p className="text-sm mb-2">
              There are some issues connecting to the backend API. The application will continue to work in demo mode.
            </p>
            <ul className="text-xs list-disc list-inside">
              {apiWarnings.map((warning, index) => (
                <li key={index}>{warning}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Patient info */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{patient?.name || "Unknown Patient"}</h1>
          <p className="text-gray-500">
            Patient ID: {patient?.patient_id || patientId} • Age: {patient?.age || "N/A"} • Gender:{" "}
            {patient?.gender || "N/A"}
          </p>
        </div>

        {/* Diagnosis Section */}
        <div className="mb-6">
          <Label htmlFor="diagnosis" className="block text-sm font-medium text-gray-700 mb-1">
            Diagnosis
          </Label>
          <Textarea
            id="diagnosis"
            value={diagnosis}
            onChange={(e) => setDiagnosis(e.target.value)}
            placeholder="Enter patient diagnosis..."
            className="w-full p-2 border border-gray-300 rounded-md"
            rows={2}
            disabled={prescriptionSaved}
          />
        </div>

        {/* Prescription Form */}
        <div className="bg-white rounded-lg shadow-md mb-6">
          <div className="bg-blue-50 p-4 rounded-t-lg">
            <h2 className="text-xl font-semibold text-blue-800">Write Prescription</h2>
            <p className="text-sm text-gray-600">Visit Date: {new Date(visitDate).toLocaleDateString()}</p>
          </div>
          <div className="p-6">
            {prescriptionSaved ? (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
                <p className="font-medium text-lg mb-4">✅ Prescription saved successfully!</p>
                <p className="text-sm mb-4">
                  Your prescription has been saved to the database. You can now print it or view the visit details.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={handlePrint} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Printer className="mr-2 h-4 w-4" />
                    Print Prescription
                  </Button>
                  <Button onClick={handleViewVisit} variant="outline" className="border-blue-600 text-blue-600">
                    <Eye className="mr-2 h-4 w-4" />
                    View Visit Details
                  </Button>
                  <Button
                    onClick={() => {
                      setPrescriptionSaved(false)
                      setMedications([{ name: "", dosage: "", frequency: "", duration: "", notes: "" }])
                      setDiagnosis("")
                      setPrescriptionId(null)
                    }}
                    variant="outline"
                  >
                    Write New Prescription
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <Label className="block text-sm font-medium text-gray-700">Medications</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleAddMedication}
                      className="text-blue-600 border-blue-600"
                    >
                      <Plus className="mr-1 h-4 w-4" /> Add Medication
                    </Button>
                  </div>

                  {medications.map((medication, index) => (
                    <div key={index} className="p-4 border rounded-md mb-4 bg-gray-50">
                      <div className="mb-4">
                        <Label htmlFor={`med-name-${index}`} className="block text-sm font-medium text-gray-700 mb-1">
                          Medication Name
                        </Label>
                        <Input
                          id={`med-name-${index}`}
                          value={medication.name}
                          onChange={(e) => handleMedicationChange(index, "name", e.target.value)}
                          placeholder="e.g., Amoxicillin"
                          className="w-full p-2 border border-gray-300 rounded-md"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <Label
                            htmlFor={`med-dosage-${index}`}
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Dosage
                          </Label>
                          <Input
                            id={`med-dosage-${index}`}
                            value={medication.dosage}
                            onChange={(e) => handleMedicationChange(index, "dosage", e.target.value)}
                            placeholder="e.g., 500mg"
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                        </div>
                        <div>
                          <Label
                            htmlFor={`med-frequency-${index}`}
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Frequency
                          </Label>
                          <Input
                            id={`med-frequency-${index}`}
                            value={medication.frequency}
                            onChange={(e) => handleMedicationChange(index, "frequency", e.target.value)}
                            placeholder="e.g., Twice daily"
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <Label
                            htmlFor={`med-duration-${index}`}
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Duration
                          </Label>
                          <Input
                            id={`med-duration-${index}`}
                            value={medication.duration}
                            onChange={(e) => handleMedicationChange(index, "duration", e.target.value)}
                            placeholder="e.g., 7 days"
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                        </div>
                        <div>
                          <Label
                            htmlFor={`med-notes-${index}`}
                            className="block text-sm font-medium text-gray-700 mb-1"
                          >
                            Notes
                          </Label>
                          <Input
                            id={`med-notes-${index}`}
                            value={medication.notes}
                            onChange={(e) => handleMedicationChange(index, "notes", e.target.value)}
                            placeholder="e.g., Take with food"
                            className="w-full p-2 border border-gray-300 rounded-md"
                          />
                        </div>
                      </div>

                      {medications.length > 1 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveMedication(index)}
                          className="text-red-500 border-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="mr-1 h-4 w-4" /> Remove
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Save className="mr-2 h-4 w-4" />
                    {saving ? "Saving..." : "Save Prescription"}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
