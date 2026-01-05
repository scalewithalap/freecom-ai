"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useUser } from "@clerk/nextjs";

// Types
export interface RegionalPreferences {
  timezone: string;
  dateFormat: "short" | "medium" | "long";
  timeFormat: "12h" | "24h";
}

interface DateTimeContextValue {
  preferences: RegionalPreferences;
  isLoading: boolean;
  updatePreferences: (prefs: Partial<RegionalPreferences>) => Promise<void>;
  formatDate: (date: Date | string, format?: "short" | "medium" | "long") => string;
  formatTime: (date: Date | string) => string;
  formatDateTime: (date: Date | string) => string;
  formatRelative: (date: Date | string) => string;
}

const DEFAULT_PREFERENCES: RegionalPreferences = {
  timezone: "UTC",
  dateFormat: "medium",
  timeFormat: "12h",
};

const DateTimeContext = createContext<DateTimeContextValue | null>(null);

// SSR-safe check for browser environment
const isBrowser = typeof window !== "undefined";

// Get browser timezone
function getBrowserTimezone(): string {
  if (!isBrowser) return "UTC";
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return "UTC";
  }
}

// Provider Component
export function DateTimeProvider({ children }: { children: ReactNode }) {
  const { user, isLoaded } = useUser();
  const [preferences, setPreferences] = useState<RegionalPreferences>({
    ...DEFAULT_PREFERENCES,
    timezone: getBrowserTimezone(), // Default to browser timezone
  });
  const [isLoading, setIsLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  // Mark as hydrated after first render
  useEffect(() => {
    setHydrated(true);
  }, []);

  // Fetch user preferences
  useEffect(() => {
    if (!isLoaded) return;

    async function fetchPreferences() {
      if (!user) {
        // Use browser timezone for non-authenticated users
        setPreferences((prev) => ({
          ...prev,
          timezone: getBrowserTimezone(),
        }));
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/user/preferences");
        if (res.ok) {
          const data = await res.json();
          if (data.regionalPreferences) {
            setPreferences(data.regionalPreferences);
          }
        }
      } catch (error) {
        console.error("Failed to fetch regional preferences:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchPreferences();
  }, [isLoaded, user]);

  // Update preferences
  const updatePreferences = useCallback(
    async (newPrefs: Partial<RegionalPreferences>) => {
      const updated = { ...preferences, ...newPrefs };
      setPreferences(updated);

      if (user) {
        try {
          await fetch("/api/user/preferences", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newPrefs),
          });
        } catch (error) {
          console.error("Failed to save regional preferences:", error);
        }
      }
    },
    [preferences, user]
  );

  // Format date based on preferences
  const formatDate = useCallback(
    (date: Date | string, format?: "short" | "medium" | "long"): string => {
      // Prevent hydration mismatch by returning placeholder during SSR
      if (!hydrated) return "...";

      const dateObj = typeof date === "string" ? new Date(date) : date;
      const fmt = format || preferences.dateFormat;

      const options: Intl.DateTimeFormatOptions = {
        timeZone: preferences.timezone,
      };

      switch (fmt) {
        case "short":
          options.month = "numeric";
          options.day = "numeric";
          options.year = "2-digit";
          break;
        case "long":
          options.month = "long";
          options.day = "numeric";
          options.year = "numeric";
          break;
        case "medium":
        default:
          options.month = "short";
          options.day = "numeric";
          options.year = "numeric";
          break;
      }

      try {
        return new Intl.DateTimeFormat("en-US", options).format(dateObj);
      } catch {
        return dateObj.toLocaleDateString();
      }
    },
    [preferences.dateFormat, preferences.timezone, hydrated]
  );

  // Format time based on preferences
  const formatTime = useCallback(
    (date: Date | string): string => {
      if (!hydrated) return "...";

      const dateObj = typeof date === "string" ? new Date(date) : date;

      const options: Intl.DateTimeFormatOptions = {
        timeZone: preferences.timezone,
        hour: "numeric",
        minute: "2-digit",
        hour12: preferences.timeFormat === "12h",
      };

      try {
        return new Intl.DateTimeFormat("en-US", options).format(dateObj);
      } catch {
        return dateObj.toLocaleTimeString();
      }
    },
    [preferences.timezone, preferences.timeFormat, hydrated]
  );

  // Format date and time together
  const formatDateTime = useCallback(
    (date: Date | string): string => {
      if (!hydrated) return "...";

      const dateObj = typeof date === "string" ? new Date(date) : date;

      const options: Intl.DateTimeFormatOptions = {
        timeZone: preferences.timezone,
        hour: "numeric",
        minute: "2-digit",
        hour12: preferences.timeFormat === "12h",
      };

      switch (preferences.dateFormat) {
        case "short":
          options.month = "numeric";
          options.day = "numeric";
          options.year = "2-digit";
          break;
        case "long":
          options.month = "long";
          options.day = "numeric";
          options.year = "numeric";
          break;
        case "medium":
        default:
          options.month = "short";
          options.day = "numeric";
          options.year = "numeric";
          break;
      }

      try {
        return new Intl.DateTimeFormat("en-US", options).format(dateObj);
      } catch {
        return dateObj.toLocaleString();
      }
    },
    [preferences.dateFormat, preferences.timezone, preferences.timeFormat, hydrated]
  );

  // Format relative time (e.g., "2 hours ago")
  const formatRelative = useCallback(
    (date: Date | string): string => {
      if (!hydrated) return "...";

      const dateObj = typeof date === "string" ? new Date(date) : date;
      const now = new Date();
      const seconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);

      if (seconds < 60) return "Just now";
      if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
      if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
      if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

      // Fall back to formatted date for older dates
      return formatDate(dateObj, "medium");
    },
    [formatDate, hydrated]
  );

  return (
    <DateTimeContext.Provider
      value={{
        preferences,
        isLoading,
        updatePreferences,
        formatDate,
        formatTime,
        formatDateTime,
        formatRelative,
      }}
    >
      {children}
    </DateTimeContext.Provider>
  );
}

// Hook to use date/time formatting
export function useDateTime() {
  const context = useContext(DateTimeContext);

  if (!context) {
    // Fallback for when used outside provider (e.g., during SSR)
    return {
      preferences: DEFAULT_PREFERENCES,
      isLoading: true,
      updatePreferences: async () => {},
      formatDate: (date: Date | string) => {
        const d = typeof date === "string" ? new Date(date) : date;
        return d.toLocaleDateString();
      },
      formatTime: (date: Date | string) => {
        const d = typeof date === "string" ? new Date(date) : date;
        return d.toLocaleTimeString();
      },
      formatDateTime: (date: Date | string) => {
        const d = typeof date === "string" ? new Date(date) : date;
        return d.toLocaleString();
      },
      formatRelative: (date: Date | string) => {
        const d = typeof date === "string" ? new Date(date) : date;
        const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
        if (seconds < 60) return "Just now";
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
        return d.toLocaleDateString();
      },
    };
  }

  return context;
}

// Common timezones for quick selection
export const COMMON_TIMEZONES = [
  { value: "America/New_York", label: "Eastern Time (ET)", offset: "-05:00" },
  { value: "America/Chicago", label: "Central Time (CT)", offset: "-06:00" },
  { value: "America/Denver", label: "Mountain Time (MT)", offset: "-07:00" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)", offset: "-08:00" },
  { value: "America/Anchorage", label: "Alaska Time (AKT)", offset: "-09:00" },
  { value: "Pacific/Honolulu", label: "Hawaii Time (HT)", offset: "-10:00" },
  { value: "UTC", label: "UTC", offset: "+00:00" },
  { value: "Europe/London", label: "London (GMT)", offset: "+00:00" },
  { value: "Europe/Paris", label: "Paris (CET)", offset: "+01:00" },
  { value: "Europe/Berlin", label: "Berlin (CET)", offset: "+01:00" },
  { value: "Asia/Dubai", label: "Dubai (GST)", offset: "+04:00" },
  { value: "Asia/Kolkata", label: "India (IST)", offset: "+05:30" },
  { value: "Asia/Singapore", label: "Singapore (SGT)", offset: "+08:00" },
  { value: "Asia/Tokyo", label: "Tokyo (JST)", offset: "+09:00" },
  { value: "Australia/Sydney", label: "Sydney (AEST)", offset: "+10:00" },
];

// Get all IANA timezones
export function getAllTimezones(): { value: string; label: string }[] {
  if (!isBrowser) return COMMON_TIMEZONES;

  try {
    // Get all available timezones
    const timezones = Intl.supportedValuesOf("timeZone");
    return timezones.map((tz) => ({
      value: tz,
      label: tz.replace(/_/g, " ").replace(/\//g, " / "),
    }));
  } catch {
    // Fallback for older browsers
    return COMMON_TIMEZONES;
  }
}
