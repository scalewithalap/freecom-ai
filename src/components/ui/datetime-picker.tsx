"use client";

import { forwardRef } from "react";
import DatePicker from "react-datepicker";
import { CalendarDays } from "lucide-react";
import { useDateTime } from "@/hooks/useDateTime";
import { cn } from "@/lib/utils";
import "react-datepicker/dist/react-datepicker.css";
import "@/styles/datepicker.css";

export interface DateTimePickerProps {
  value: Date | null;
  onChange: (date: Date | null) => void;
  placeholder?: string;
  showTimeSelect?: boolean;
  className?: string;
  minDate?: Date;
  maxDate?: Date;
  disabled?: boolean;
  id?: string;
}

interface CustomInputProps {
  value?: string;
  onClick?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

// Custom input component - defined outside to prevent recreation on render
const CustomInput = forwardRef<HTMLButtonElement, CustomInputProps>(
  ({ value, onClick, placeholder, disabled, className }, ref) => (
    <button
      type="button"
      ref={ref}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-left transition-colors",
        "hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className
      )}
    >
      <CalendarDays className="w-4 h-4 text-gray-400 shrink-0" />
      <span className={cn(value ? "text-gray-900" : "text-gray-400")}>
        {value || placeholder}
      </span>
    </button>
  )
);
CustomInput.displayName = "CustomInput";

export function DateTimePicker({
  value,
  onChange,
  placeholder = "Select date & time.",
  showTimeSelect = true,
  className,
  maxDate,
  disabled = false,
  id,
}: DateTimePickerProps) {
  const { preferences } = useDateTime();

  // Determine date format based on preferences
  const getDateFormat = () => {
    const timeFormat = preferences.timeFormat === "12h" ? "h:mm aa" : "HH:mm";

    switch (preferences.dateFormat) {
      case "short":
        return showTimeSelect ? `MM/dd/yy ${timeFormat}` : "MM/dd/yy";
      case "long":
        return showTimeSelect ? `MMMM d, yyyy ${timeFormat}` : "MMMM d, yyyy";
      case "medium":
      default:
        return showTimeSelect ? `MMM d, yyyy ${timeFormat}` : "MMM d, yyyy";
    }
  };

  return (
    <DatePicker
      id={id}
      selected={value}
      onChange={onChange}
      showTimeInput
      timeInputLabel="Time:"
      dateFormat={getDateFormat()}
      minDate={new Date()}
      maxDate={maxDate}
      disabled={disabled}
      customInput={
        <CustomInput
          placeholder={placeholder}
          disabled={disabled}
          className={className}
        />
      }
      popperClassName="react-datepicker-popper-custom"
      calendarClassName="react-datepicker-calendar-custom"
      showPopperArrow={false}
      popperPlacement="bottom-start"
    />
  );
}

// Helper to convert ISO string to Date
export function parseISOToDate(isoString: string | null): Date | null {
  if (!isoString) return null;
  const date = new Date(isoString);
  return isNaN(date.getTime()) ? null : date;
}

// Helper to convert Date to ISO string suitable for datetime-local input
export function formatDateToISO(date: Date | null): string {
  if (!date) return "";
  // Get local ISO string
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - offset * 60 * 1000);
  return localDate.toISOString().slice(0, 16);
}
