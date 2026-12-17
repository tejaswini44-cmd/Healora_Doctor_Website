"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"

// Sample patients data
const patients = [
  { id: "PT-001", name: "James Wilson" },
  { id: "PT-002", name: "Emily Johnson" },
  { id: "PT-003", name: "Michael Brown" },
  { id: "PT-004", name: "Sarah Davis" },
  { id: "PT-005", name: "Robert Miller" },
]

interface TestResult {
  id: string
  test: string
  value: string
  unit: string
  reference: string
  flag?: string
}

export default function AddLabReportPage() {
  const router = useRouter()
  const { toast } = useToast()

  const [reportData, setReportData] = useState({
    name: "",
    patientId: "",
    doctor: "Dr. Sarah Johnson",
    notes: "",
  })

  const [testResults, setTestResults] = useState<TestResult[]>([
    { id: "1", test: "", value: "", unit: "", reference: "" },
  ])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setReportData({ ...reportData, [name]: value })
  }

  const handleSelectChange = (name: string, value: string) => {
    setReportData({ ...reportData, [name]: value })
  }

  const addTestResult = () => {
    const newId = (testResults.length + 1).toString()
    setTestResults([...testResults, { id: newId, test: "", value: "", unit: "", reference: "" }])
  }

  const removeTestResult = (id: string) => {
    if (testResults.length > 1) {
      setTestResults(testResults.filter((result) => result.id !== id))
    } else {
      toast({
        title: "Cannot remove",
        description: "At least one test result is required",
        variant: "destructive",
      })
    }
  }

  const updateTestResult = (id: string, field: keyof TestResult, value: string) => {
    setTestResults(testResults.map((result) => (result.id === id ? { ...result, [field]: value } : result)))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()

    // Validate form
    if (!reportData.name || !reportData.patientId) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    const isValid = testResults.every((result) => result.test && result.value && result.unit && result.reference)

    if (!isValid) {
      toast({
        title: "Incomplete test results",
        description: "Please fill in all test result fields",
        variant: "destructive",
      })
      return
    }

    // In a real app, you would save the lab report to your database here
    toast({
      title: "Lab report saved",
      description: "The lab report has been saved successfully",
    })

    // Navigate back
    router.push("/dashboard/nurse-management")
  }

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Button variant="ghost" asChild className="mb-4">
        <div onClick={() => router.back()} className="flex cursor-pointer items-center gap-2">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Nurse Management</span>
        </div>
      </Button>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Add Lab Report</h1>
      </div>

      <form onSubmit={handleSave}>
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Report Information</CardTitle>
            <CardDescription>Enter the basic information for this lab report</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">Report Name</Label>
                <Input
                  id="name"
                  name="name"
                  value={reportData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Complete Blood Count"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="patient">Patient</Label>
                <Select value={reportData.patientId} onValueChange={(value) => handleSelectChange("patientId", value)}>
                  <SelectTrigger id="patient">
                    <SelectValue placeholder="Select a patient" />
                  </SelectTrigger>
                  <SelectContent>
                    {patients.map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.name} ({patient.id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="doctor">Ordering Physician</Label>
                <Input
                  id="doctor"
                  name="doctor"
                  value={reportData.doctor}
                  onChange={handleInputChange}
                  placeholder="e.g., Dr. Sarah Johnson"
                  required
                />
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  value={reportData.notes}
                  onChange={handleInputChange}
                  placeholder="Enter any additional notes or observations"
                  className="min-h-[100px]"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Test Results</CardTitle>
            <CardDescription>Add the test results for this lab report</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {testResults.map((result, index) => (
                <div key={result.id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-medium">Test Result {index + 1}</h3>
                    {testResults.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTestResult(result.id)}
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Remove
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor={`test-name-${result.id}`}>Test Name</Label>
                      <Input
                        id={`test-name-${result.id}`}
                        value={result.test}
                        onChange={(e) => updateTestResult(result.id, "test", e.target.value)}
                        placeholder="e.g., White Blood Cell Count"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`test-value-${result.id}`}>Value</Label>
                      <Input
                        id={`test-value-${result.id}`}
                        value={result.value}
                        onChange={(e) => updateTestResult(result.id, "value", e.target.value)}
                        placeholder="e.g., 7.5"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`test-unit-${result.id}`}>Unit</Label>
                      <Input
                        id={`test-unit-${result.id}`}
                        value={result.unit}
                        onChange={(e) => updateTestResult(result.id, "unit", e.target.value)}
                        placeholder="e.g., x10^9/L"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`test-reference-${result.id}`}>Reference Range</Label>
                      <Input
                        id={`test-reference-${result.id}`}
                        value={result.reference}
                        onChange={(e) => updateTestResult(result.id, "reference", e.target.value)}
                        placeholder="e.g., 4.0-11.0"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor={`test-flag-${result.id}`}>Flag (optional)</Label>
                      <Select
                        value={result.flag || ""}
                        onValueChange={(value) => updateTestResult(result.id, "flag", value)}
                      >
                        <SelectTrigger id={`test-flag-${result.id}`}>
                          <SelectValue placeholder="Select a flag (if applicable)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">None</SelectItem>
                          <SelectItem value="H">High (H)</SelectItem>
                          <SelectItem value="L">Low (L)</SelectItem>
                          <SelectItem value="A">Abnormal (A)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                onClick={addTestResult}
                className="w-full flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Another Test Result
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" className="flex items-center gap-2">
            <Save className="h-4 w-4" />
            Save Lab Report
          </Button>
        </div>
      </form>
    </div>
  )
}
