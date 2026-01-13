"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Mail, Sparkles, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function NewsletterCapture() {
  const prefersReducedMotion = useReducedMotion();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useState(() => {
    setIsMounted(true);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          source: "homepage_capture",
          tags: ["homepage"],
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSubmitted(true);
        toast.success("You're in! Check your email for your discount code.");
      } else {
        if (data.error?.includes("already subscribed")) {
          toast.info(
            "You're already subscribed! Check your email for updates."
          );
        } else {
          toast.error(data.error || "Something went wrong. Please try again.");
        }
      }
    } catch (error) {
      console.error("Newsletter signup error:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section
      className="py-20 md:py-28 bg-linear-to-br from-us-headline via-gray-900 to-(--us-headline) relative overflow-hidden"
      aria-label="Newsletter signup"
    >
      {/* Decorative Gradient Orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-us-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          className="text-center"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-white/90 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4 text-[#F5A623]" />
            Exclusive Offer
          </div>

          {/* Headline */}
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-6">
            Get 10% Off Your
            <br />
            <span className="bg-linear-to-r from-us-primary to-[#FF6B6B] bg-clip-text text-transparent">
              First Purchase
            </span>
          </h2>

          {/* Subheadline */}
          <p className="text-lg text-white/70 max-w-xl mx-auto mb-10">
            Join our newsletter and get exclusive tips, early access to new
            products, and a 10% discount code delivered to your inbox.
          </p>

          {/* Form or Success State */}
          {submitted ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-3 px-6 py-4 rounded-full bg-green-500/20 border border-green-500/40 text-green-400"
            >
              <CheckCircle className="w-6 h-6" />
              <span className="font-semibold">
                You&apos;re in! Check your email for your discount code.
              </span>
            </motion.div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row items-center gap-3 max-w-lg mx-auto"
            >
              <div className="relative flex-1 w-full">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-12 pr-4 py-4 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white placeholder:text-white/50 focus:outline-none focus:ring-2 focus:ring-us-primary/50 focus:border-transparent transition-all"
                  required
                  aria-label="Email address"
                />
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto bg-us-primary hover:bg-purple-600 text-white font-bold px-8 py-4 rounded-full transition-all duration-300 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Get My 10% Off"
                )}
              </Button>
            </form>
          )}

          {/* Trust Note */}
          <p className="mt-6 text-sm text-white/40">
            No spam, ever. Unsubscribe anytime.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
