"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  DollarSign,
  Clock,
  Wallet,
  Check,
  Loader2,
  AlertCircle,
  TrendingUp,
  Users,
  ArrowRight,
  BarChart,
  Megaphone,
  Star,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { siteConfig } from "@/lib/site-config";

// Testimonials Data
const testimonials = [
  {
    text: `${siteConfig.name} converted better than any other tool I promoted this year. The product actually solves a problem.`,
    author: "Alex Hormozi (Not really)",
    role: "Content Creator",
  },
  {
    text: "The 30-day cookie is a lifesaver. I get paid for sales I drove weeks ago.",
    author: "Sarah Jenkins",
    role: "Tech Reviewer",
  },
];

export default function AffiliateApplyPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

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
            router.push("/affiliate");
            return;
          }
        }
      } catch {
        // Ignore errors
      }
      setCheckingStatus(false);
    };

    checkAffiliateStatus();
  }, [isLoaded, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!user) {
      router.push("/login?redirect=/affiliate/apply");
      return;
    }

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
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-40 text-center">
            <div className="bg-white/50 backdrop-blur-xl p-8 rounded-2xl border border-white/20 shadow-xl">
              <Loader2 className="w-10 h-10 text-zh-primary animate-spin mx-auto" />
              <p className="text-gray-500 mt-4">Checking eligibility...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const isGuest = !user;

  if (success) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-40 text-center">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white/80 backdrop-blur-xl p-10 rounded-2xl border border-white/40 shadow-2xl"
            >
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Check className="w-10 h-10 text-green-600" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-zh-headline mb-3">
                Welcome Aboard!
              </h1>
              <p className="text-gray-600 text-lg">
                Your application has been submitted successfully. Redirecting
                you to your dashboard...
              </p>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: TrendingUp, text: "Affiliate Program" }}
          title="Partner With Us."
          gradientTitle="Monetize Your Influence"
          description="Join the high-performance network. Earn industry-leading commissions by empowering your audience with tools that actually work."
          floatingElements={[
            {
              content: <DollarSign className="w-14 h-14 text-green-500/30" />,
              position: "top-20 right-[15%]",
              delay: 0,
            },
            {
              content: <Users className="w-12 h-12 text-blue-500/30" />,
              position: "bottom-32 left-[10%]",
              delay: 1,
            },
            {
              content: <TrendingUp className="w-10 h-10 text-purple-500/30" />,
              position: "top-40 left-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto pb-20">
          {/* Benefits Grid */}
          <div className="grid md:grid-cols-3 gap-6 mb-20 -mt-8 relative z-20 px-4">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true }}
              className="glass-content-card p-8 text-center"
            >
              <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center mx-auto mb-4 text-green-600">
                <DollarSign className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-zh-headline mb-1">
                High Commission
              </h3>
              <p className="text-gray-600">Earn 10% on every sale you refer</p>
            </motion.div>

            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="glass-content-card p-8 text-center"
            >
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-4 text-blue-600">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-zh-headline mb-1">
                30-Day Cookie
              </h3>
              <p className="text-gray-600">
                Get credit for sales up to a month later
              </p>
            </motion.div>

            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
              className="glass-content-card p-8 text-center"
            >
              <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center mx-auto mb-4 text-purple-600">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-zh-headline mb-1">
                Fast Payouts
              </h3>
              <p className="text-gray-600">Withdraw your earnings from $50</p>
            </motion.div>
          </div>

          {/* New Insight: Marketing Assets Preview */}
          <section className="mb-20">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-heading font-bold text-zh-headline mb-2">
                Everything You Need to Scale
              </h2>
              <p className="text-gray-600">
                We provide the tools. You bring the audience.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="glass-content-card p-6 flex flex-col items-center text-center">
                <div className="bg-orange-50 p-4 rounded-full mb-4">
                  <BarChart className="w-8 h-8 text-orange-500" />
                </div>
                <h3 className="font-bold text-lg mb-2">Real-Time Analytics</h3>
                <p className="text-gray-500 text-sm">
                  Track clicks, conversions, and payouts in real-time from your
                  dashboard.
                </p>
              </div>
              <div className="glass-content-card p-6 flex flex-col items-center text-center">
                <div className="bg-indigo-50 p-4 rounded-full mb-4">
                  <Megaphone className="w-8 h-8 text-indigo-500" />
                </div>
                <h3 className="font-bold text-lg mb-2">Creative Assets</h3>
                <p className="text-gray-500 text-sm">
                  Access high-converting banners, email swipes, and social
                  posts.
                </p>
              </div>
              <div className="glass-content-card p-6 flex flex-col items-center text-center">
                <div className="bg-pink-50 p-4 rounded-full mb-4">
                  <Star className="w-8 h-8 text-pink-500" />
                </div>
                <h3 className="font-bold text-lg mb-2">Exclusive Offers</h3>
                <p className="text-gray-500 text-sm">
                  Get unique discount codes for your audience to boost
                  conversion.
                </p>
              </div>
            </div>
          </section>

          <div className="grid lg:grid-cols-12 gap-12 items-start">
            {/* Left Column: How it Works & Testimonials */}
            <div className="lg:col-span-5 space-y-8">
              <div className="glass-content-card p-8 bg-linear-to-br from-zh-primary/5 to-purple-600/5">
                <h2 className="text-2xl font-bold text-zh-headline mb-6">
                  How It Works
                </h2>
                <div className="space-y-8">
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-zh-primary text-white flex items-center justify-center font-bold shrink-0">
                      1
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1">
                        Join the Program
                      </h3>
                      <p className="text-gray-600">
                        Fill out the application form. We review quickly.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-zh-primary text-white flex items-center justify-center font-bold shrink-0">
                      2
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1">Promote Links</h3>
                      <p className="text-gray-600">
                        Share your unique referral link with your audience.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="w-8 h-8 rounded-full bg-zh-primary text-white flex items-center justify-center font-bold shrink-0">
                      3
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1">Earn Cash</h3>
                      <p className="text-gray-600">
                        Get paid directly to your bank account or PayPal.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Testimonials (New Insight) */}
              <div className="space-y-4">
                <h3 className="font-bold text-gray-400 uppercase tracking-widest text-xs">
                  Community Voices
                </h3>
                {testimonials.map((t, idx) => (
                  <div
                    key={idx}
                    className="glass-content-card p-4 text-sm bg-white/40"
                  >
                    <p className="italic text-gray-600 mb-2">"{t.text}"</p>
                    <p className="font-bold text-zh-headline">
                      — {t.author},{" "}
                      <span className="font-normal text-gray-500">
                        {t.role}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Form */}
            <div className="lg:col-span-7">
              {isGuest && (
                <div className="mb-6 p-6 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-bold text-amber-800 mb-1">
                      Account Required
                    </h3>
                    <p className="text-amber-700">
                      You need to{" "}
                      <Link
                        href="/login?redirect=/affiliate/apply"
                        className="underline font-semibold hover:text-amber-900"
                      >
                        sign in
                      </Link>{" "}
                      to submit your affiliate application.
                    </p>
                  </div>
                </div>
              )}

              <motion.div
                initial={
                  shouldAnimate ? { opacity: 0, scale: 0.98 } : undefined
                }
                whileInView={
                  shouldAnimate ? { opacity: 1, scale: 1 } : undefined
                }
                viewport={{ once: true }}
                className="glass-content-card p-8 lg:p-10"
              >
                <div className="mb-8">
                  <h2 className="text-3xl font-heading font-bold text-zh-headline">
                    Application Form
                  </h2>
                  <p className="text-gray-500 mt-2">
                    Tell us a bit about yourself.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        placeholder="John Doe"
                        required
                        className="bg-white/50"
                      />
                    </div>
                    <div className="space-y-2">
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
                        className="bg-white/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="website">Website URL (Optional)</Label>
                    <Input
                      id="website"
                      type="url"
                      value={formData.website_url}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          website_url: e.target.value,
                        })
                      }
                      placeholder="https://yourwebsite.com"
                      className="bg-white/50"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Social Channels (Optional)</Label>
                    <div className="grid md:grid-cols-3 gap-4">
                      <Input
                        placeholder="@instagram"
                        value={formData.instagram}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            instagram: e.target.value,
                          })
                        }
                        className="bg-white/50"
                      />
                      <Input
                        placeholder="@twitter"
                        value={formData.twitter}
                        onChange={(e) =>
                          setFormData({ ...formData, twitter: e.target.value })
                        }
                        className="bg-white/50"
                      />
                      <Input
                        placeholder="YouTube Channel"
                        value={formData.youtube}
                        onChange={(e) =>
                          setFormData({ ...formData, youtube: e.target.value })
                        }
                        className="bg-white/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="note">
                      Why do you want to join? (Optional)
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
                      placeholder={`Tell us how you plan to promote ${siteConfig.name}...`}
                      rows={4}
                      className="bg-white/50 resize-none"
                    />
                  </div>

                  <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl border border-gray-100">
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
                    <Label
                      htmlFor="terms"
                      className="text-sm text-gray-600 leading-snug cursor-pointer"
                    >
                      I agree to the{" "}
                      <Link
                        href="/legal/terms"
                        className="text-zh-primary font-semibold hover:underline"
                      >
                        Affiliate Terms & Conditions
                      </Link>
                      . I understand that the minimum payout threshold is $50.
                    </Label>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-xl flex items-center gap-2 text-sm font-medium animate-shake">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full bg-zh-primary hover:bg-zh-primary-hover text-white font-bold py-6 text-lg rounded-xl shadow-lg hover:shadow-zh-primary/25 transition-all"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Submitting Application...
                      </>
                    ) : (
                      <>
                        Submit Application{" "}
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>
                </form>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
