"use client";

import { useState } from "react";
import { Loader2, CheckCircle, BellPlusIcon } from "lucide-react";

export function FooterNewsletterForm() {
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
      <div className="flex items-center justify-center gap-2 text-sm text-green-400">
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
          placeholder="Enter your best email."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 px-4 py-3 rounded-lg text-md transition-colors focus:outline-none bg-white/5 border border-white/20 text-white placeholder:text-white/50 focus:border-white/40 focus:bg-white/10"
          disabled={isLoading}
          required
        />
        <button
          type="submit"
          disabled={isLoading}
          className="px-5 py-3 rounded-lg text-sm font-medium transition-all disabled:opacity-50 bg-zh-primary hover:bg-purple-600 text-white shadow-lg shadow-(--zh-primary)/25"
        >
          {isLoading ? (
            <span className="flex items-center font-semibold text-lg">
              Subscribing...
              <Loader2 className="w-5 h-5 ml-1.5 animate-spin" />
            </span>
          ) : (
            <span className="flex items-center font-semibold text-lg">
              Subscribe
              <BellPlusIcon className="w-5 h-5 ml-1.5" />
            </span>
          )}
        </button>
      </div>
      {status === "error" && <p className="text-sm text-red-500">{message}</p>}
      <p className="text-[17px] text-white">
        Don't worry! We promise to never spam you.
      </p>
    </form>
  );
}

export default FooterNewsletterForm;
