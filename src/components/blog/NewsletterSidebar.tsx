"use client";

import { useState } from "react";
import { Mail, Loader2, CheckCircle, Bell } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

export function NewsletterSidebar() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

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
        body: JSON.stringify({ email, source: "blog-sidebar" }),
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
      <div className="glass-content-card p-6">
        <div className="flex items-center gap-3 text-green-600">
          <CheckCircle className="w-5 h-5" />
          <span className="font-medium">{message}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-content-card p-6 w-full">
      <h3 className="font-heading font-bold text-lg text-us-headline mb-2">
        Subscribe to the {siteConfig.name} Newsletter.
      </h3>
      <p className="text-sm text-(--us-body)/60 mb-4">
        Stay informed with expert analysis, industry trends, and actionable
        tips.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-(--us-body)/40" />
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-[#e5e5e5] rounded-lg text-sm placeholder:text-(--us-body)/40 focus:outline-none focus:border-us-primary focus:ring-1 focus:ring-us-primary/20 transition-all"
            disabled={isLoading}
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="font-bold w-full py-3 bg-purple-600 hover:bg-us-primary text-white rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <span className="flex items-center">
              Subscribe
              <Bell className="w-4 h-4 ml-1.5" />
            </span>
          )}
        </button>

        {status === "error" && (
          <p className="text-red-500 text-xs">{message}</p>
        )}

        <p className="text-sm text-center text-(--us-body)/50">
          We care about your{" "}
          <Link
            href="/legal/privacy"
            className="underline hover:text-us-primary"
          >
            privacy
          </Link>
          , we won't spam you.
        </p>
      </form>
    </div>
  );
}
