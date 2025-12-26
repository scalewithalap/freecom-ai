"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  DollarSign,
  Clock,
  Wallet,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

export default function AffiliateApplyPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    website_url: "",
    instagram: "",
    twitter: "",
    youtube: "",
    application_note: "",
    agreedToTerms: false,
  });

  // Check if user already has an affiliate account
  useEffect(() => {
    if (!isLoaded || !user) {
      setCheckingStatus(false);
      return;
    }

    const checkAffiliateStatus = async () => {
      try {
        const res = await fetch("/api/affiliate");
        if (res.ok) {
          const data = await res.json();
          if (data.isAffiliate) {
            // User already has an affiliate account, redirect them
            router.push("/affiliate");
            return;
          }
        }
      } catch {
        // Ignore errors, allow form to show
      }
      setCheckingStatus(false);
    };

    checkAffiliateStatus();
  }, [isLoaded, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formData.agreedToTerms) {
      setError("You must agree to the affiliate terms and conditions");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/affiliate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          website_url: formData.website_url || null,
          social_links: {
            instagram: formData.instagram || null,
            twitter: formData.twitter || null,
            youtube: formData.youtube || null,
          },
          application_note: formData.application_note || null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to submit application");
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/affiliate");
      }, 2000);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!isLoaded || checkingStatus) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-12">
              <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto" />
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-12">
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-[#1a1a1a]/30" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-[#070707] mb-2">
                Sign in required
              </h1>
              <p className="text-[#1a1a1a]/60 mb-6">
                Please sign in to apply for the affiliate program.
              </p>
              <Link href="/login">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-8">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (success) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-8">
              <div className="w-16 h-16 bg-linear-to-br from-green-100 to-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-[#070707] mb-2">
                Application Submitted!
              </h1>
              <p className="text-[#1a1a1a]/60">
                We&apos;ll review your application and get back to you soon.
                Redirecting to dashboard...
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
          {/* Back Link */}
          <Link
            href="/affiliate"
            className="inline-flex items-center text-[#1a1a1a]/60 hover:text-[#CB0000] mb-8 transition-colors group text-sm"
          >
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Affiliate
          </Link>

          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="font-heading text-3xl font-bold mb-4">
              Apply to Join Our Affiliate Program
            </h1>
            <p className="text-gray-600">
              Fill out the form below to apply. Applications are typically
              reviewed within 1-2 business days.
            </p>
          </div>

          {/* Benefits */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-white p-4 rounded-lg text-center shadow-sm">
              <DollarSign className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <p className="font-semibold text-sm">10% Commission</p>
            </div>
            <div className="bg-white p-4 rounded-lg text-center shadow-sm">
              <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
              <p className="font-semibold text-sm">30-Day Cookie</p>
            </div>
            <div className="bg-white p-4 rounded-lg text-center shadow-sm">
              <Wallet className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <p className="font-semibold text-sm">$50 Min Payout</p>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Personal Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="John Doe"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="john@example.com"
                    required
                    defaultValue={user?.emailAddresses[0]?.emailAddress || ""}
                  />
                </div>
              </div>

              {/* Website */}
              <div>
                <Label htmlFor="website">Website URL (optional)</Label>
                <Input
                  id="website"
                  type="url"
                  value={formData.website_url}
                  onChange={(e) =>
                    setFormData({ ...formData, website_url: e.target.value })
                  }
                  placeholder="https://yourwebsite.com"
                />
              </div>

              {/* Social Links */}
              <div>
                <Label>Social Media (optional)</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                  <Input
                    placeholder="@instagram"
                    value={formData.instagram}
                    onChange={(e) =>
                      setFormData({ ...formData, instagram: e.target.value })
                    }
                  />
                  <Input
                    placeholder="@twitter"
                    value={formData.twitter}
                    onChange={(e) =>
                      setFormData({ ...formData, twitter: e.target.value })
                    }
                  />
                  <Input
                    placeholder="YouTube channel"
                    value={formData.youtube}
                    onChange={(e) =>
                      setFormData({ ...formData, youtube: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Application Note */}
              <div>
                <Label htmlFor="note">
                  Why do you want to join? (optional)
                </Label>
                <Textarea
                  id="note"
                  value={formData.application_note}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      application_note: e.target.value,
                    })
                  }
                  placeholder="Tell us about yourself and how you plan to promote our products..."
                  rows={4}
                />
              </div>

              {/* Terms */}
              <div className="flex items-start gap-3">
                <Checkbox
                  id="terms"
                  checked={formData.agreedToTerms}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      agreedToTerms: checked === true,
                    })
                  }
                />
                <Label htmlFor="terms" className="text-sm text-gray-600">
                  I agree to the affiliate program{" "}
                  <Link
                    href="/legal/terms"
                    className="text-[#CB0000] hover:underline"
                  >
                    terms and conditions
                  </Link>
                  . I understand that payouts require a minimum balance of $50.
                </Label>
              </div>

              {/* Error */}
              {error && (
                <div className="p-4 bg-red-50 text-red-600 rounded-lg flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              {/* Submit */}
              <Button
                type="submit"
                className="w-full bg-[#CB0000] hover:bg-[#6900FF] text-white"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Submitting...
                  </>
                ) : (
                  "Submit Application"
                )}
              </Button>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
