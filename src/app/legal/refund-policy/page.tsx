"use client";

import { motion, useReducedMotion } from "motion/react";
import { RotateCcw, ArrowLeft, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

export default function RefundPolicyPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        {/* Hero Header */}
        <section className="glass-hero-section py-12 relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <Link
                href="/"
                className="inline-flex items-center text-[#1a1a1a]/60 hover:text-[#CB0000] mb-6 transition-colors group text-sm"
              >
                <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                Back to Home
              </Link>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-full bg-linear-to-br from-[#F5A623]/10 to-[#CB0000]/10 flex items-center justify-center">
                  <RotateCcw className="w-6 h-6 text-[#F5A623]" />
                </div>
                <div>
                  <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                    Refund Policy
                  </h1>
                  <p className="text-[#1a1a1a]/50 text-sm">
                    Last updated: December 17, 2024
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Content */}
        <section className="glass-page-section py-12 relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="glass-content-card p-8 md:p-12"
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div
                className="prose prose-lg max-w-none text-[#1a1a1a]/80
                prose-headings:font-heading prose-headings:text-[#070707]
                prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4
                prose-a:text-[#CB0000] prose-a:no-underline hover:prose-a:underline
                prose-strong:text-[#070707]
                prose-ul:list-disc prose-ul:ml-6
                prose-li:mb-2"
              >
                {/* Important Notice */}
                <div className="not-prose p-6 glass-feature-card border-l-4 border-amber-500 mb-8 flex gap-4">
                  <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-[#070707] font-heading font-bold mb-1">
                      Important Notice
                    </h3>
                    <p className="text-[#1a1a1a]/70 text-base mb-0">
                      Due to the digital nature of our products,{" "}
                      <strong className="text-[#070707]">
                        all sales are final
                      </strong>
                      . Once a purchase is complete and download access is
                      granted, we cannot offer refunds.
                    </p>
                  </div>
                </div>

                <h2>Why No Refunds?</h2>
                <p>
                  Our products are digital downloads that are instantly
                  accessible after purchase. Unlike physical goods, digital
                  products cannot be &ldquo;returned&rdquo; in any meaningful
                  way—once you&apos;ve downloaded and accessed the content, the
                  value has been transferred.
                </p>

                <h2>Before You Purchase</h2>
                <p>We encourage you to:</p>
                <ul>
                  <li>Read the full product description carefully</li>
                  <li>
                    Review the &ldquo;What&apos;s Inside&rdquo; section on each
                    product page
                  </li>
                  <li>
                    Check the product format to ensure compatibility with your
                    devices
                  </li>
                  <li>Read our FAQ section for answers to common questions</li>
                  <li>
                    Contact us if you have any questions before purchasing
                  </li>
                </ul>

                <h2>Exceptions</h2>
                <p>
                  We may consider refunds in the following exceptional
                  circumstances:
                </p>
                <ul>
                  <li>
                    <strong>Technical Issues:</strong> If you experience
                    technical problems accessing your purchase that we cannot
                    resolve
                  </li>
                  <li>
                    <strong>Duplicate Purchases:</strong> If you accidentally
                    purchase the same product twice
                  </li>
                  <li>
                    <strong>Incorrect Product:</strong> If you receive a
                    different product than what was ordered
                  </li>
                </ul>
                <p>
                  In these cases, please contact us within 7 days of purchase at{" "}
                  <a href="mailto:contact@zeroheadache.co">
                    contact@zeroheadache.co
                  </a>{" "}
                  with your order details and a description of the issue.
                </p>

                <h2>Subscriptions</h2>
                <p>For Premium subscription members:</p>
                <ul>
                  <li>You may cancel your subscription at any time</li>
                  <li>
                    Cancellation takes effect at the end of your current billing
                    period
                  </li>
                  <li>No refunds are provided for partial months</li>
                  <li>You retain access until the end of your paid period</li>
                </ul>

                <h2>Contact Us</h2>
                <p>
                  If you have questions about this policy or need assistance,
                  please contact us at{" "}
                  <a href="mailto:contact@zeroheadache.co">
                    contact@zeroheadache.co
                  </a>
                </p>
              </div>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
