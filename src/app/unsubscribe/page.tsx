"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { MailX, CheckCircle, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroOrbs } from "@/components/shared/PageAnimations";

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const [isUnsubscribing, setIsUnsubscribing] = useState(false);
  const [isUnsubscribed, setIsUnsubscribed] = useState(false);
  const [error, setError] = useState("");
  const [enteredEmail, setEnteredEmail] = useState(email || "");

  useEffect(() => {
    // If email is provided in URL and has a token, auto-unsubscribe
    const token = searchParams.get("token");
    if (email && token) {
      handleUnsubscribe(email);
    }
  }, [email, searchParams]);

  const handleUnsubscribe = async (emailToUnsubscribe: string) => {
    setError("");
    setIsUnsubscribing(true);

    try {
      const res = await fetch("/api/email/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailToUnsubscribe }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to unsubscribe");
      }

      setIsUnsubscribed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setIsUnsubscribing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (enteredEmail) {
      handleUnsubscribe(enteredEmail);
    }
  };

  return (
    <motion.div
      className="glass-content-card p-8 max-w-md w-full text-center"
      initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
      animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.5 }}
    >
      {isUnsubscribed ? (
        <div className="space-y-6">
          <div className="w-20 h-20 mx-auto bg-linear-to-br from-green-100 to-green-50 rounded-full flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-zh-headline">
            You&apos;ve Been Unsubscribed
          </h1>
          <p className="text-(--zh-body)/60">
            We&apos;re sorry to see you go! You won&apos;t receive any more
            marketing emails from us.
          </p>
          <p className="text-sm text-(--zh-body)/50">
            Changed your mind? You can always{" "}
            <Link href="/subscribe" className="text-zh-primary hover:underline">
              re-subscribe
            </Link>{" "}
            anytime.
          </p>
          <Link href="/">
            <Button
              variant="outline"
              className="border-gray-200/60 hover:border-zh-primary hover:text-zh-primary rounded-full px-6"
            >
              Return Home
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="w-20 h-20 mx-auto bg-linear-to-br from-gray-100 to-gray-50 rounded-full flex items-center justify-center">
            <MailX className="w-10 h-10 text-(--zh-body)/40" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-zh-headline">
            Unsubscribe
          </h1>
          <p className="text-(--zh-body)/60">
            We&apos;re sorry to see you go. Enter your email below to
            unsubscribe from our mailing list.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              placeholder="Enter your email"
              value={enteredEmail}
              onChange={(e) => setEnteredEmail(e.target.value)}
              required
              className="w-full px-4 py-3 border border-gray-200/60 rounded-lg text-center bg-white/70 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-zh-primary focus:border-transparent"
            />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button
              type="submit"
              disabled={isUnsubscribing || !enteredEmail}
              variant="outline"
              className="w-full border-gray-200/60 hover:border-zh-primary hover:text-zh-primary rounded-full"
            >
              {isUnsubscribing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Unsubscribing...
                </>
              ) : (
                "Unsubscribe"
              )}
            </Button>
          </form>

          <p className="text-xs text-(--zh-body)/40">
            You can re-subscribe anytime from our website.
          </p>
        </div>
      )}
    </motion.div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-20 glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10">
          <Suspense
            fallback={
              <div className="glass-content-card p-12 flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
              </div>
            }
          >
            <UnsubscribeContent />
          </Suspense>
        </div>
      </main>

      <Footer />
    </div>
  );
}
