"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Mail,
  MessageSquare,
  HelpCircle,
  Send,
  CheckCircle,
  Loader2,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

const categories = [
  { value: "general", label: "General Inquiry" },
  { value: "support", label: "Product Support" },
  { value: "billing", label: "Billing Issue" },
  { value: "partnership", label: "Partnership" },
  { value: "feedback", label: "Feedback" },
  { value: "other", label: "Other" },
];

export default function ContactPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    category: "general",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Simulate form submission
    await new Promise((resolve) => setTimeout(resolve, 1500));

    setIsSubmitting(false);
    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <motion.div
              className="glass-content-card p-12"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-20 h-20 bg-linear-to-br from-green-100 to-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                Message Sent!
              </h1>
              <p className="text-[#1a1a1a]/70 mb-8">
                Thanks for reaching out. We&apos;ll get back to you within 24-48
                hours.
              </p>
              <Button
                onClick={() => {
                  setIsSubmitted(false);
                  setFormData({
                    name: "",
                    email: "",
                    category: "general",
                    message: "",
                  });
                }}
                variant="outline"
                className="rounded-full px-6"
              >
                Send Another Message
              </Button>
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
      <main className="pt-24 pb-20 glass-page-section relative min-h-screen">
        <MinimalOrbs />
        {/* Page Header */}
        <section className="glass-hero-section py-16 relative z-10">
          <HeroOrbs />
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 glass-card px-4 py-2 rounded-full mb-6">
                <Mail className="w-4 h-4 text-[#CB0000]" />
                <span className="text-[#070707] text-sm font-medium">
                  Let&apos;s Connect
                </span>
              </div>
              <h1 className="font-heading text-4xl md:text-5xl font-bold text-[#070707] mb-4">
                Get in Touch
              </h1>
              <p className="text-[#1a1a1a]/70 text-lg max-w-2xl mx-auto">
                Have a question or need support? We&apos;re here to help. Send
                us a message and we&apos;ll respond within 24-48 hours.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="glass-page-section py-12 relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-3 gap-12">
              {/* Contact Info */}
              <motion.div
                className="lg:col-span-1 space-y-8"
                initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <div className="glass-content-card p-6">
                  <h2 className="font-heading font-bold text-xl text-[#070707] mb-4">
                    Contact Information
                  </h2>
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-linear-to-br from-[#CB0000]/10 to-[#FF6B6B]/10 rounded-lg flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5 text-[#CB0000]" />
                      </div>
                      <div>
                        <p className="font-medium text-[#070707]">Email</p>
                        <a
                          href="mailto:contact@zeroheadache.co"
                          className="text-[#1a1a1a]/70 hover:text-[#CB0000] transition-colors"
                        >
                          contact@zeroheadache.co
                        </a>
                      </div>
                    </div>
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-linear-to-br from-purple-600/10 to-[#9B4DFF]/10 rounded-lg flex items-center justify-center shrink-0">
                        <MessageSquare className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-medium text-[#070707]">
                          Response Time
                        </p>
                        <p className="text-[#1a1a1a]/70">24-48 hours</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-feature-card p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <HelpCircle className="w-5 h-5 text-purple-600" />
                    <h3 className="font-semibold text-[#070707]">Quick Help</h3>
                  </div>
                  <p className="text-sm text-[#1a1a1a]/70 mb-3">
                    Check our FAQ for instant answers to common questions.
                  </p>
                  <Link
                    href="/#faq"
                    className="text-[#CB0000] text-sm font-medium hover:underline inline-flex items-center gap-1 group"
                  >
                    View FAQ
                    <span className="group-hover:translate-x-1 transition-transform">
                      →
                    </span>
                  </Link>
                </div>
              </motion.div>

              {/* Contact Form */}
              <motion.div
                className="lg:col-span-2"
                initial={shouldAnimate ? { opacity: 0, x: 20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <div className="glass-content-card p-8">
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid sm:grid-cols-2 gap-6">
                      <div>
                        <Label htmlFor="name" className="text-[#070707]">
                          Your Name
                        </Label>
                        <Input
                          id="name"
                          value={formData.name}
                          onChange={(e) =>
                            setFormData({ ...formData, name: e.target.value })
                          }
                          placeholder="John Doe"
                          required
                          className="mt-1 bg-white/50 border-gray-200/60 focus:border-[#CB0000]"
                        />
                      </div>
                      <div>
                        <Label htmlFor="email" className="text-[#070707]">
                          Email Address
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          placeholder="you@example.com"
                          required
                          className="mt-1 bg-white/50 border-gray-200/60 focus:border-[#CB0000]"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="category" className="text-[#070707]">
                        Category
                      </Label>
                      <select
                        id="category"
                        value={formData.category}
                        onChange={(e) =>
                          setFormData({ ...formData, category: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white/50 px-3 py-2 text-sm focus:border-[#CB0000] focus:ring-1 focus:ring-[#CB0000] outline-none"
                      >
                        {categories.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="message" className="text-[#070707]">
                        Message
                      </Label>
                      <textarea
                        id="message"
                        value={formData.message}
                        onChange={(e) =>
                          setFormData({ ...formData, message: e.target.value })
                        }
                        placeholder="How can we help you?"
                        required
                        rows={6}
                        className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white/50 px-3 py-2 text-sm focus:border-[#CB0000] focus:ring-1 focus:ring-[#CB0000] outline-none resize-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-[#CB0000] hover:bg-purple-600 text-white font-bold py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                    >
                      {isSubmitting ? (
                        <span className="flex items-center gap-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Sending...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <Send className="w-5 h-5" />
                          Send Message
                        </span>
                      )}
                    </Button>
                  </form>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
