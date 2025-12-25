/**
 * Environment Variable Validation Utility
 *
 * Validates required environment variables at startup and provides
 * type-safe access to environment configuration.
 */

// Required environment variables for the application
const REQUIRED_ENV_VARS = {
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: {
    required: true,
    description: "Supabase project URL",
  },
  NEXT_PUBLIC_SUPABASE_ANON_KEY: {
    required: true,
    description: "Supabase anonymous key for client-side",
  },
  SUPABASE_SERVICE_ROLE_KEY: {
    required: true,
    description: "Supabase service role key for server-side",
  },

  // Clerk
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: {
    required: true,
    description: "Clerk publishable key",
  },
  CLERK_SECRET_KEY: {
    required: true,
    description: "Clerk secret key for server-side",
  },

  // Optional but recommended
  ADMIN_EMAILS: {
    required: false,
    description: "Comma-separated list of admin email addresses",
  },
  RESEND_API_KEY: {
    required: false,
    description: "Resend API key for email sending",
  },
  RESEND_WEBHOOK_SECRET: {
    required: false,
    description: "Resend webhook signing secret",
  },
  PADDLE_WEBHOOK_SECRET: {
    required: false,
    description: "Paddle webhook signing secret",
  },
} as const;

type EnvVarName = keyof typeof REQUIRED_ENV_VARS;

interface ValidationResult {
  isValid: boolean;
  missing: string[];
  warnings: string[];
}

/**
 * Validate all required environment variables
 * Call this at application startup to catch missing config early
 */
export function validateEnv(): ValidationResult {
  const missing: string[] = [];
  const warnings: string[] = [];

  for (const [key, config] of Object.entries(REQUIRED_ENV_VARS)) {
    const value = process.env[key];

    if (config.required && !value) {
      missing.push(`${key}: ${config.description}`);
    } else if (!config.required && !value) {
      warnings.push(`${key}: ${config.description} (optional but recommended)`);
    }
  }

  return {
    isValid: missing.length === 0,
    missing,
    warnings,
  };
}

/**
 * Validate and throw if required env vars are missing
 * Use in API routes or server-side code that needs guaranteed config
 */
export function ensureEnv(vars: EnvVarName[]): void {
  const missing: string[] = [];

  for (const varName of vars) {
    if (!process.env[varName]) {
      const config = REQUIRED_ENV_VARS[varName];
      missing.push(`${varName}: ${config.description}`);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables:\n${missing.join("\n")}`
    );
  }
}

/**
 * Get environment variable with type safety
 */
export function getEnv(name: EnvVarName, defaultValue?: string): string {
  const value = process.env[name];
  if (!value && defaultValue === undefined) {
    const config = REQUIRED_ENV_VARS[name];
    if (config.required) {
      throw new Error(`Missing required environment variable: ${name}`);
    }
    return "";
  }
  return value || defaultValue || "";
}

/**
 * Get admin emails as an array
 */
export function getAdminEmails(): string[] {
  const emails = process.env.NEXT_PUBLIC_ADMIN_EMAILS;
  if (!emails) return [];
  return emails
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Check if environment is production
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Check if environment is development
 */
export function isDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}

/**
 * Log validation results (call during app initialization)
 */
export function logEnvValidation(): void {
  const result = validateEnv();

  if (!result.isValid) {
    console.error("❌ Missing required environment variables:");
    result.missing.forEach((m) => console.error(`   - ${m}`));
  }

  if (result.warnings.length > 0 && isDevelopment()) {
    console.warn("⚠️ Optional environment variables not set:");
    result.warnings.forEach((w) => console.warn(`   - ${w}`));
  }

  if (result.isValid) {
    console.log("✅ Environment validation passed");
  }
}
