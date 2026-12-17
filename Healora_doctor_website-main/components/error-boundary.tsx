"use client"

import { Component, type ErrorInfo, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { AlertTriangle } from "lucide-react"

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    }
  }

  static getDerivedStateFromError(error: Error) {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log the error
    console.error("Error caught by ErrorBoundary:", error, errorInfo)

    // Update state to store error info
    this.setState({
      errorInfo,
    })
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    })
  }

  render() {
    if (this.state.hasError) {
      // You can render any custom fallback UI
      return (
        this.props.fallback || (
          <div className="min-h-80 flex flex-col items-center justify-center p-6 rounded-lg border border-red-200 bg-red-50 text-red-800 max-w-lg mx-auto my-8">
            <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
            <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
            <p className="text-center mb-4">{this.state.error?.message || "An unexpected error occurred"}</p>
            <div className="text-xs opacity-75 mb-4 max-h-40 overflow-auto bg-white/50 p-4 rounded w-full">
              <pre>{this.state.error?.toString()}</pre>
              {this.state.errorInfo?.componentStack && (
                <pre className="mt-2">{this.state.errorInfo.componentStack}</pre>
              )}
            </div>
            <div className="flex gap-4">
              <Button onClick={this.handleReset} className="bg-red-600 hover:bg-red-700">
                Try again
              </Button>
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
                className="border-red-500 text-red-600 hover:bg-red-100"
              >
                Reload page
              </Button>
            </div>
          </div>
        )
      )
    }

    return this.props.children
  }
}

export default ErrorBoundary
