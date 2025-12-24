"use client";

import { useState } from "react";
import { Mail, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface NewsletterSignupInlineProps {
  postId?: string;
  source?: string;
  className?: string;
  variant?: "default" | "minimal";
}

export function NewsletterSignupInline({
  postId,
  source = "blog",
  className = "",
  variant = "default",
}: NewsletterSignupInlineProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || loading) return;

    setLoading(true);
    setStatus("idle");

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, postId, source }),
      });

      const data = await res.json();

      if (res.ok) {
        setStatus("success");
        setMessage(data.message || "Thanks for subscribing!");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.error || "Something went wrong. Please try again.");
      }
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (status === "success") {
    return (
      <div
        className={`bg-green-50 border border-green-200 rounded-2xl p-6 text-center ${className}`}
      >
        <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
        <h3 className="font-heading font-bold text-lg text-[#070707] mb-1">
          You&apos;re subscribed!
        </h3>
        <p className="text-gray-600 text-sm">{message}</p>
      </div>
    );
  }

  if (variant === "minimal") {
    return (
      <form onSubmit={handleSubmit} className={`flex gap-2 ${className}`}>
        <Input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="flex-1"
        />
        <Button
          type="submit"
          disabled={loading}
          className="bg-[#CB0000] hover:bg-[#6900FF]"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Mail className="w-4 h-4" />
          )}
        </Button>
      </form>
    );
  }

  return (
    <div
      className={`bg-linear-to-br from-[#CB0000]/5 to-[#6900FF]/5 border border-[#CB0000]/10 rounded-2xl p-8 ${className}`}
    >
      <div className="max-w-lg mx-auto text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 bg-[#CB0000] rounded-2xl mb-4">
          <Mail className="w-7 h-7 text-white" />
        </div>
        <h3 className="font-heading font-bold text-2xl text-[#070707] mb-2">
          Get actionable insights
        </h3>
        <p className="text-gray-600 mb-6">
          Join thousands of entrepreneurs receiving our best strategies every
          week.
        </p>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-3"
        >
          <Input
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={loading}
            className="bg-[#CB0000] hover:bg-[#6900FF] px-8"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Subscribing...
              </>
            ) : (
              "Subscribe"
            )}
          </Button>
        </form>

        {status === "error" && (
          <div className="flex items-center justify-center gap-2 mt-4 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" />
            {message}
          </div>
        )}

        <p className="text-xs text-gray-400 mt-4">
          No spam. Unsubscribe anytime.
        </p>
      </div>
    </div>
  );
}
