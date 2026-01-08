"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Only log detailed errors in development
    // In production, errors are captured by Next.js and assigned a digest
    if (process.env.NODE_ENV === "development") {
      console.error("Application error:", error);
    }
  }, [error]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full text-center">
        {/* Error Icon */}
        <div className="w-20 h-20 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
          <AlertTriangle className="w-10 h-10 text-zh-primary" />
        </div>

        {/* Error Message */}
        <h1 className="font-heading text-3xl font-bold text-zh-headline mb-4">
          Something went wrong
        </h1>
        <p className="text-gray-600 mb-8">
          We apologize for the inconvenience. An unexpected error occurred.
          Please try again or return to the homepage.
        </p>

        {/* Error Details - Development shows full message, Production shows only digest */}
        {process.env.NODE_ENV === "development" && error.message && (
          <div className="bg-gray-100 rounded-lg p-4 mb-6 text-left">
            <p className="text-xs font-mono text-gray-600 break-all">
              {error.message}
            </p>
            {error.digest && (
              <p className="text-xs text-gray-400 mt-2">
                Error ID: {error.digest}
              </p>
            )}
          </div>
        )}
        {process.env.NODE_ENV === "production" && error.digest && (
          <p className="text-xs text-gray-400 mb-6">
            Reference: {error.digest}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={reset}
            className="bg-zh-primary hover:bg-purple-600 text-white font-semibold"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
          <Link href="/">
            <Button
              variant="outline"
              className="border-gray-300 hover:border-zh-primary hover:text-zh-primary font-semibold w-full sm:w-auto"
            >
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Button>
          </Link>
        </div>

        {/* Support Link */}
        <p className="text-sm text-gray-500 mt-8">
          Need help?{" "}
          <Link
            href="/contact"
            className="text-zh-primary hover:underline font-medium"
          >
            Contact Support
          </Link>
        </p>
      </div>
    </div>
  );
}
