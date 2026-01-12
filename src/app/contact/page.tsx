"use client";

import { useState } from "react";
import {
  Mail,
  MessageSquare,
  Send,
  MapPin,
  Clock,
  CheckCircle,
  Loader2,
  HelpCircle,
  FileText,
  Search,
  Globe,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { siteConfig } from "@/lib/site-config";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    category: "General Inquiry",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSubmitting(false);
    setIsSuccess(true);
    setFormData({
      name: "",
      email: "",
      category: "General Inquiry",
      message: "",
    });
  };

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: MessageSquare, text: "Support & Sales" }}
          title="Let's Build Something"
          gradientTitle="Extraordinary"
          description="We're here to help you execute faster. Reach out for support, partnerships, or just to say hello."
          primaryCta={{
            text: "Send Message",
            href: "#contact-form",
            icon: Send,
          }}
          floatingElements={[
            {
              content: <Mail className="w-12 h-12 text-blue-500/30" />,
              position: "top-20 left-[10%]",
              delay: 0,
            },
            {
              content: (
                <MessageSquare className="w-16 h-16 text-purple-500/30" />
              ),
              position: "bottom-20 right-[5%]",
              delay: 1,
            },
            {
              content: <Send className="w-8 h-8 text-pink-500/30" />,
              position: "top-40 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-12 space-y-20">
          {/* Before You Ask (New Insight) */}
          <section className="max-w-5xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl font-bold text-zh-headline">
                Check These First
              </h2>
              <p className="text-gray-600">
                Save time by checking our self-serve resources.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: HelpCircle,
                  title: "Help Center",
                  text: "Browse FAQs and Guides",
                  link: "/faq",
                  color: "text-blue-600 bg-blue-50",
                },
                {
                  icon: FileText,
                  title: "Documentation",
                  text: "Technical API Docs",
                  link: "/docs",
                  color: "text-purple-600 bg-purple-50",
                },
                {
                  icon: Search,
                  title: "Order Status",
                  text: "Track your purchases",
                  link: "/account",
                  color: "text-green-600 bg-green-50",
                },
              ].map((item, idx) => (
                <Link
                  key={idx}
                  href={item.link}
                  className="glass-content-card p-6 flex items-center gap-4 hover:shadow-md transition-shadow group"
                >
                  <div
                    className={`w-12 h-12 rounded-xl ${item.color} flex items-center justify-center shrink-0`}
                  >
                    <item.icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-zh-headline group-hover:text-zh-primary transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-sm text-gray-500">{item.text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <div className="grid lg:grid-cols-2 gap-12 items-start">
            {/* Left Column: Info Cards */}
            <div className="space-y-6">
              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                viewport={{ once: true }}
                className="glass-content-card p-8"
              >
                <h2 className="text-2xl font-heading font-bold text-zh-headline mb-6">
                  Contact Channels
                </h2>
                <div className="space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-zh-headline">
                        General Support
                      </h3>
                      <p className="text-gray-600 mb-1">
                        For technical issues and general questions.
                      </p>
                      <a
                        href={`mailto:${siteConfig.email.support}`}
                        className="text-zh-primary hover:underline font-medium"
                      >
                        {siteConfig.email.support}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-zh-headline">
                        Sales & Partnerships
                      </h3>
                      <p className="text-gray-600 mb-1">
                        For enterprise inquiries and business proposals.
                      </p>
                      <a
                        href={`mailto:${siteConfig.email.sales}`}
                        className="text-zh-primary hover:underline font-medium"
                      >
                        {siteConfig.email.sales}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-zh-headline">
                        Response Time
                      </h3>
                      <p className="text-gray-600">
                        We typically respond within 24-48 business hours.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="glass-content-card p-8 bg-linear-to-br from-zh-primary/5 to-purple-600/5 border-zh-primary/10"
              >
                <div className="flex items-center gap-3 mb-4">
                  <MapPin className="w-6 h-6 text-zh-primary" />
                  <h3 className="font-bold text-xl text-zh-headline">
                    Global Headquarters
                  </h3>
                </div>
                <p className="text-gray-600 leading-relaxed mb-6">
                  {siteConfig.legalName}
                  <br />
                  123 Innovation Drive, Suite 400
                  <br />
                  San Francisco, CA 94107
                </p>
                <div className="flex items-center gap-2 text-sm text-gray-500 pt-4 border-t border-gray-200/50">
                  <Globe className="w-4 h-4" />
                  Serving customers in 85+ countries
                </div>
              </motion.div>
            </div>

            {/* Right Column: Contact Form */}
            <motion.div
              id="contact-form"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              viewport={{ once: true }}
              className="glass-content-card p-8 lg:p-10 sticky top-24"
            >
              <div className="mb-8">
                <h2 className="text-3xl font-heading font-bold text-zh-headline mb-2">
                  Send us a Message
                </h2>
                <p className="text-gray-600">
                  Fill out the form below and we&apos;ll get back to you
                  shortly.
                </p>
              </div>

              {isSuccess ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-8 text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <h3 className="text-xl font-bold text-green-800 mb-2">
                    Message Sent!
                  </h3>
                  <p className="text-green-700 mb-6">
                    Thank you for reaching out. We&apos;ll be in touch soon.
                  </p>
                  <Button
                    onClick={() => setIsSuccess(false)}
                    variant="outline"
                    className="border-green-200 text-green-700 hover:bg-green-100"
                  >
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        required
                        className="bg-white/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="john@example.com"
                        value={formData.email}
                        onChange={(e) =>
                          setFormData({ ...formData, email: e.target.value })
                        }
                        required
                        className="bg-white/50"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Topic</Label>
                    <select
                      id="category"
                      className="flex h-10 w-full rounded-md border border-input bg-white/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      value={formData.category}
                      onChange={(e) =>
                        setFormData({ ...formData, category: e.target.value })
                      }
                    >
                      <option>General Inquiry</option>
                      <option>Technical Support</option>
                      <option>Billing & Subscriptions</option>
                      <option>Partnerships</option>
                      <option>Feedback</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      placeholder="How can we help you?"
                      rows={5}
                      value={formData.message}
                      onChange={(e) =>
                        setFormData({ ...formData, message: e.target.value })
                      }
                      required
                      className="bg-white/50 resize-none"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-zh-primary hover:bg-purple-600 text-white font-bold py-6 text-lg rounded-xl transition-all duration-300 shadow-lg hover:shadow-zh-primary/25"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                        Sending...
                      </>
                    ) : (
                      <>
                        Send Message
                        <Send className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
