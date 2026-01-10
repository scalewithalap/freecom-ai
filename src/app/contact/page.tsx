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
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MinimalOrbs } from "@/components/shared/PageAnimations";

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
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-16 text-center">
            <motion.div
              className="glass-content-card p-12"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-20 h-20 bg-linear-to-br from-green-100 to-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-zh-headline mb-4">
                Message Sent!
              </h1>
              <p className="text-(--zh-body)/70 mb-8">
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
      <main className="pb-20 glass-page-section relative min-h-screen">
        {/* Internal Hero Section */}
        <InternalHeroSection
          badge={{ icon: Mail, text: "Contact Us" }}
          title="Get in"
          gradientTitle="Touch"
          description="Have a question or need support? We're here to help. Send us a message and we'll respond within 24-48 hours."
          floatingElements={[
            {
              content: <Mail className="w-12 h-12 text-blue-400/30" />,
              position: "top-20 left-[10%]",
              delay: 0,
            },
            {
              content: (
                <MessageSquare className="w-16 h-16 text-purple-400/30" />
              ),
              position: "bottom-20 right-[5%]",
              delay: 1,
            },
            {
              content: <Send className="w-8 h-8 text-pink-400/30" />,
              position: "top-40 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <section className="glass-page-section py-12 relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto">
            <div className="grid lg:grid-cols-3 gap-12">
              {/* Contact Info */}
              <motion.div
                className="lg:col-span-1 space-y-8"
                initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <div className="glass-content-card p-6">
                  <h2 className="font-heading font-bold text-xl text-zh-headline mb-4">
                    Contact Information
                  </h2>
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-linear-to-br from-zh-primary/10 to-[#FF6B6B]/10 rounded-lg flex items-center justify-center shrink-0">
                        <Mail className="w-5 h-5 text-zh-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-zh-headline">Email</p>
                        <a
                          href="mailto:contact@zeroheadache.co"
                          className="text-(--zh-body)/70 hover:text-zh-primary transition-colors"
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
                        <p className="font-medium text-zh-headline">
                          Response Time
                        </p>
                        <p className="text-(--zh-body)/70">24-48 hours</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-feature-card p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <HelpCircle className="w-5 h-5 text-purple-600" />
                    <h3 className="font-semibold text-zh-headline">
                      Quick Help
                    </h3>
                  </div>
                  <p className="text-sm text-(--zh-body)/70 mb-3">
                    Check our FAQ for instant answers to common questions.
                  </p>
                  <Link
                    href="/faq"
                    className="text-zh-primary text-sm font-medium hover:underline inline-flex items-center gap-1 group"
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
                        <Label htmlFor="name" className="text-zh-headline">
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
                          className="mt-1 bg-white/50 border-gray-200/60 focus:border-zh-primary"
                        />
                      </div>
                      <div>
                        <Label htmlFor="email" className="text-zh-headline">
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
                          className="mt-1 bg-white/50 border-gray-200/60 focus:border-zh-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="category" className="text-zh-headline">
                        Category
                      </Label>
                      <select
                        id="category"
                        value={formData.category}
                        onChange={(e) =>
                          setFormData({ ...formData, category: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white/50 px-3 py-2 text-sm focus:border-zh-primary focus:ring-1 focus:ring-zh-primary outline-none"
                      >
                        {categories.map((cat) => (
                          <option key={cat.value} value={cat.value}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="message" className="text-zh-headline">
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
                        className="mt-1 w-full rounded-lg border border-gray-200/60 bg-white/50 px-3 py-2 text-sm focus:border-zh-primary focus:ring-1 focus:ring-zh-primary outline-none resize-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-zh-primary hover:bg-purple-600 text-white font-bold py-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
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
