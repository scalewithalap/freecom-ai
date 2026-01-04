"use client";

import { motion, useReducedMotion } from "motion/react";
import { FileText, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

export default function TermsPage() {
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
                <div className="w-12 h-12 rounded-full bg-linear-to-br from-purple-600/10 to-[#CB0000]/10 flex items-center justify-center">
                  <FileText className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                    Terms of Service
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
                <h2>1. Acceptance of Terms</h2>
                <p>
                  By accessing or using Zero Headache (&ldquo;we,&rdquo;
                  &ldquo;our,&rdquo; or &ldquo;us&rdquo;), you agree to be bound
                  by these Terms of Service. If you do not agree to these terms,
                  do not use our services.
                </p>

                <h2>2. Products and Services</h2>
                <p>
                  Zero Headache sells digital products including ebooks,
                  templates, courses, and other downloadable materials. All
                  products are delivered electronically.
                </p>

                <h2>3. License Grant</h2>
                <p>
                  Upon purchase, you are granted a non-exclusive,
                  non-transferable license to use the purchased digital products
                  for personal or business use. You may not:
                </p>
                <ul>
                  <li>Resell, redistribute, or share products with others</li>
                  <li>Claim ownership or authorship of our products</li>
                  <li>Use products to create competing products</li>
                  <li>Remove any branding or attribution from products</li>
                </ul>

                <h2>4. Payment Terms</h2>
                <p>
                  All prices are listed in USD. Payment is processed securely
                  through Paddle. By making a purchase, you represent that you
                  have the right to use the payment method provided.
                </p>

                <h2>5. Intellectual Property</h2>
                <p>
                  All content, including text, graphics, logos, and digital
                  products, is the property of Zero Headache and is protected by
                  copyright and other intellectual property laws.
                </p>

                <h2>6. User Accounts</h2>
                <p>
                  You are responsible for maintaining the confidentiality of
                  your account credentials and for all activities that occur
                  under your account.
                </p>

                <h2>7. Limitation of Liability</h2>
                <p>
                  To the maximum extent permitted by law, Zero Headache shall
                  not be liable for any indirect, incidental, special,
                  consequential, or punitive damages resulting from your use of
                  our products or services.
                </p>

                <h2>8. Disclaimer</h2>
                <p>
                  Our products are provided for educational and informational
                  purposes only. Results may vary and depend on individual
                  effort, business conditions, and other factors. We do not
                  guarantee specific outcomes.
                </p>

                <h2>9. Changes to Terms</h2>
                <p>
                  We reserve the right to modify these terms at any time.
                  Continued use of our services after changes constitutes
                  acceptance of the modified terms.
                </p>

                <h2>10. Contact</h2>
                <p>
                  For questions about these Terms of Service, contact us at{" "}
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
