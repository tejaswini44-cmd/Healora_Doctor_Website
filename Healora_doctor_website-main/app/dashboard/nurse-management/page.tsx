"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Plus, Users, Phone, Mail, User, MoreVertical, Trash2 } from "lucide-react"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"

interface Nurse {
  id: number
  nurse_id: string
  name: string
  email: string
  phone: string
  experience: string
  address: string
  has_photo: number
  created_at: string
}

export default function NurseManagementPage() {
  const [nurses, setNurses] = useState<Nurse[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const fetchNurses = async () => {
    try {
      setLoading(true)
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
      const response = await fetch(`${apiUrl}/nurses`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`)
      }

      const result = await response.json()
      console.log("Nurses API response:", result)

      if (result.success) {
        setNurses(result.data || [])
      } else {
        throw new Error(result.error || "Failed to fetch nurses")
      }
    } catch (error) {
      console.error("Error fetching nurses:", error)
      toast({
        title: "Error",
        description: "Failed to load nurses data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const deleteNurse = async (nurseId: number) => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api"
      const response = await fetch(`${apiUrl}/nurses/${nurseId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`)
      }

      const result = await response.json()

      if (result.success) {
        // Remove nurse from local state
        setNurses(nurses.filter((nurse) => nurse.id !== nurseId))
        toast({
          title: "Success",
          description: "Nurse deleted successfully",
        })
      } else {
        throw new Error(result.error || "Failed to delete nurse")
      }
    } catch (error) {
      console.error("Error deleting nurse:", error)
      toast({
        title: "Error",
        description: "Failed to delete nurse",
        variant: "destructive",
      })
    }
  }

  useEffect(() => {
    fetchNurses()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="text-blue-600">Loading nurses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 bg-gradient-to-br from-slate-50 to-blue-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-6">
          <div className="h-12 w-12 rounded-full bg-blue-600 flex items-center justify-center">
            <Users className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Nurse Management
            </h1>
            <p className="text-gray-600">Manage nursing staff and their information</p>
          </div>
        </div>
        <Button asChild className="bg-blue-600 hover:bg-blue-700">
          <Link href="/dashboard/nurse-management/add-nurse" className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Add New Nurse
          </Link>
        </Button>
      </div>

      {/* Stats Box Below Title */}
      <div className="mb-8">
        <div className="bg-white rounded-xl shadow-lg px-10 py-6 border border-blue-100 max-w-md">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
              <Users className="h-7 w-7 text-white" />
            </div>
            <div>
              <p className="text-lg font-medium text-gray-600">Total Nurses</p>
              <p className="text-3xl font-bold text-gray-900">{nurses.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Nurses Grid */}
      {nurses.length === 0 ? (
        <Card className="border-0 shadow-lg">
          <CardContent className="p-12 text-center">
            <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <Users className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No Nurses Found</h3>
            <p className="text-gray-600 mb-6">Get started by adding your first nurse to the system.</p>
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <Link href="/dashboard/nurse-management/add-nurse" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add First Nurse
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {nurses.map((nurse) => (
            <Card key={nurse.id} className="border-0 shadow-lg hover:shadow-xl transition-shadow">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    {nurse.has_photo ? (
                      <img
                        src={`/api/nurses/${nurse.id}/photo`}
                        alt={nurse.name}
                        className="h-16 w-16 rounded-full object-cover border-4 border-white shadow-lg"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement
                          target.style.display = "none"
                          target.nextElementSibling?.classList.remove("hidden")
                        }}
                      />
                    ) : null}
                    <div
                      className={`h-16 w-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center border-4 border-white shadow-lg ${
                        nurse.has_photo ? "hidden" : ""
                      }`}
                    >
                      <User className="h-8 w-8 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{nurse.name}</CardTitle>
                    <CardDescription className="text-sm text-gray-600">{nurse.nurse_id}</CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-gray-100">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => deleteNurse(nurse.id)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Nurse
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail className="h-4 w-4" />
                  <span className="truncate">{nurse.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone className="h-4 w-4" />
                  <span>{nurse.phone}</span>
                </div>
                {nurse.experience && (
                  <div className="flex items-start gap-2 text-sm text-gray-600">
                    <User className="h-4 w-4 mt-0.5" />
                    <span className="line-clamp-2">{nurse.experience}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span>Added: {new Date(nurse.created_at).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
