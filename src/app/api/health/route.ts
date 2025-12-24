import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  version: string;
  checks: {
    database: {
      status: "up" | "down";
      latencyMs?: number;
      error?: string;
    };
    memory: {
      usedMB: number;
      limitMB: number;
      percentUsed: number;
    };
  };
}

// GET /api/health - Health check endpoint
export async function GET() {
  const startTime = Date.now();

  const health: HealthStatus = {
    status: "healthy",
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || "1.0.0",
    checks: {
      database: {
        status: "down",
      },
      memory: {
        usedMB: 0,
        limitMB: 0,
        percentUsed: 0,
      },
    },
  };

  // Check database connectivity
  try {
    const supabase = createServerSupabaseClient();
    const dbStart = Date.now();

    // Simple query to test database connection
    const { error } = await supabase.from("products").select("id").limit(1);

    const dbLatency = Date.now() - dbStart;

    if (error) {
      health.checks.database = {
        status: "down",
        latencyMs: dbLatency,
        error: error.message,
      };
      health.status = "degraded";
    } else {
      health.checks.database = {
        status: "up",
        latencyMs: dbLatency,
      };
    }
  } catch (error) {
    health.checks.database = {
      status: "down",
      error: error instanceof Error ? error.message : "Unknown error",
    };
    health.status = "unhealthy";
  }

  // Check memory usage (Node.js process)
  try {
    const memUsage = process.memoryUsage();
    const usedMB = Math.round(memUsage.heapUsed / 1024 / 1024);
    const limitMB = Math.round(memUsage.heapTotal / 1024 / 1024);
    const percentUsed = Math.round((usedMB / limitMB) * 100);

    health.checks.memory = {
      usedMB,
      limitMB,
      percentUsed,
    };

    // Warn if memory usage is high
    if (percentUsed > 90) {
      health.status = health.status === "unhealthy" ? "unhealthy" : "degraded";
    }
  } catch {
    // Memory check is optional, don't fail health check
  }

  // Determine HTTP status code
  const statusCode =
    health.status === "healthy"
      ? 200
      : health.status === "degraded"
        ? 200 // Still return 200 for degraded (service is running)
        : 503; // Service unavailable for unhealthy

  return NextResponse.json(health, {
    status: statusCode,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Response-Time": `${Date.now() - startTime}ms`,
    },
  });
}
