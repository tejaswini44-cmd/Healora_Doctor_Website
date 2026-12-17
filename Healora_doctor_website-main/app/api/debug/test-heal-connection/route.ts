export async function GET() {
  console.log("=== DEBUG API CALLED ===")

  try {
    const headers = { ...corsHeaders, "Content-Type": "application/json" }

    let connection: mysql.Connection | null = null
    try {
      connection = await mysql.createConnection(dbConfig)

      // Get doctor info for debug
      const [rows] = await connection.execute("SELECT id, name, email, password FROM doctors WHERE email = ?", [
        "doctor@example.com",
      ])

      const doctors = rows as any[]
      const doctor = doctors[0]

      return NextResponse.json(
        {
          success: true,
          message: "Debug info retrieved",
          data: {
            email: doctor?.email || "doctor@example.com",
            passwordHash: doctor?.password || "No password set",
            plainPassword: "password123", // For testing
            testPassword: "password123",
            doctorExists: !!doctor,
            doctorName: doctor?.name || "Dr. Test",
          },
        },
        { headers },
      )
    } finally {
      if (connection) {
        await connection.end()
      }
    }
  } catch (error: any) {
    console.error("=== DEBUG API ERROR ===", error)

    return NextResponse.json(
      {
        success: false,
        message: "Debug info not available",
        error: error.message,
        data: {
          email: "doctor@example.com",
          passwordHash: "Not available",
          plainPassword: "password123",
          testPassword: "password123",
          doctorExists: false,
        },
      },
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    )
  }
}
