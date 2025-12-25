"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { MailX, CheckCircle, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

function UnsubscribeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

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
    <div className="max-w-md w-full text-center">
      {isUnsubscribed ? (
        <div className="space-y-6">
          <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-[#070707]">
            You&apos;ve Been Unsubscribed
          </h1>
          <p className="text-gray-600">
            We&apos;re sorry to see you go! You won&apos;t receive any more
            marketing emails from us.
          </p>
          <p className="text-sm text-gray-500">
            Changed your mind? You can always{" "}
            <Link href="/subscribe" className="text-[#CB0000] hover:underline">
              re-subscribe
            </Link>{" "}
            anytime.
          </p>
          <Link href="/">
            <Button
              variant="outline"
              className="border-gray-300 hover:border-[#CB0000] hover:text-[#CB0000]"
            >
              Return Home
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
            <MailX className="w-10 h-10 text-gray-600" />
          </div>
          <h1 className="font-heading text-3xl font-bold text-[#070707]">
            Unsubscribe
          </h1>
          <p className="text-gray-600">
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
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center focus:outline-none focus:ring-2 focus:ring-[#CB0000] focus:border-transparent"
            />

            {error && <p className="text-sm text-red-600">{error}</p>}

            <Button
              type="submit"
              disabled={isUnsubscribing || !enteredEmail}
              variant="outline"
              className="w-full border-gray-300 hover:border-[#CB0000] hover:text-[#CB0000]"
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

          <p className="text-xs text-gray-400">
            You can re-subscribe anytime from our website.
          </p>
        </div>
      )}
    </div>
  );
}

export default function UnsubscribePage() {
  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4 py-20">
        <Suspense
          fallback={
            <div className="flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
            </div>
          }
        >
          <UnsubscribeContent />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}
