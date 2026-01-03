"use client";

import { useState } from "react";
import { ArrowRight, Loader2, CheckCircle } from "lucide-react";

interface FooterNewsletterFormProps {
  variant?: "light" | "dark";
}

export function FooterNewsletterForm({
  variant = "light",
}: FooterNewsletterFormProps) {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const isDark = variant === "dark";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    setStatus("idle");
    setMessage("");

    try {
      const res = await fetch("/api/email/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus("success");
        setMessage(data.message || "Thanks for subscribing!");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.error || "Something went wrong");
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (status === "success") {
    return (
      <div
        className={`flex items-center justify-center gap-2 text-sm ${
          isDark ? "text-green-400" : "text-green-600"
        }`}
      >
        <CheckCircle className="w-4 h-4" />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 w-full">
      <div className="flex gap-2 w-full">
        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`flex-1 px-4 py-3 rounded-lg text-sm transition-colors focus:outline-none ${
            isDark
              ? "bg-white/5 border border-white/20 text-white placeholder:text-white/40 focus:border-white/40 focus:bg-white/10"
              : "bg-transparent border border-gray-800 text-gray-900 placeholder:text-gray-700 focus:border-[#CB0000]"
          }`}
          disabled={isLoading}
          required
        />
        <button
          type="submit"
          disabled={isLoading}
          className={`px-5 py-3 rounded-lg text-sm font-medium transition-all disabled:opacity-50 ${
            isDark
              ? "bg-[#CB0000] hover:bg-[#e53935] text-white shadow-lg shadow-[#CB0000]/25"
              : "bg-[#CB0000] hover:bg-[#6900FF] text-white"
          }`}
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ArrowRight className="w-4 h-4" />
          )}
        </button>
      </div>
      {status === "error" && (
        <p className={`text-xs ${isDark ? "text-red-400" : "text-red-500"}`}>
          {message}
        </p>
      )}
      <p className={`text-xs ${isDark ? "text-white/40" : "text-gray-500"}`}>
        We promise to never spam you. Unsubscribe anytime.
      </p>
    </form>
  );
}

export default FooterNewsletterForm;
