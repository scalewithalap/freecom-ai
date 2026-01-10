"use client";

import { motion, useReducedMotion } from "motion/react";
import { Shield, Lock, Eye } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { MinimalOrbs } from "@/components/shared/PageAnimations";

export default function PrivacyPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pb-20">
        {/* Internal Hero Section */}
        <InternalHeroSection
          badge={{ icon: Shield, text: "Legal" }}
          title="Privacy"
          gradientTitle="Policy"
          description="Last updated: December 17, 2024"
          floatingElements={[
            {
              content: <Shield className="w-14 h-14 text-blue-400/20" />,
              position: "top-20 right-[10%]",
              delay: 0,
            },
            {
              content: <Lock className="w-10 h-10 text-purple-400/20" />,
              position: "bottom-10 left-[8%]",
              delay: 1,
            },
            {
              content: <Eye className="w-8 h-8 text-indigo-400/20" />,
              position: "top-32 left-[15%]",
              delay: 0.5,
            },
          ]}
        />

        {/* Content */}
        <section className="glass-page-section py-12 relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto">
            <motion.div
              className="glass-content-card p-8 md:p-12"
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div
                className="prose prose-lg max-w-none text-(--zh-body)/80
                prose-headings:font-heading prose-headings:text-zh-headline
                prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-4
                prose-a:text-zh-primary prose-a:no-underline hover:prose-a:underline
                prose-strong:text-zh-headline
                prose-ul:list-disc prose-ul:ml-6
                prose-li:mb-2"
              >
                <h2>1. Information We Collect</h2>
                <p>
                  We collect information you provide directly to us, such as
                  when you create an account, make a purchase, or contact us for
                  support.
                </p>
                <ul>
                  <li>
                    <strong>Account Information:</strong> Email address, name,
                    and password
                  </li>
                  <li>
                    <strong>Payment Information:</strong> Processed securely
                    through Paddle; we don&apos;t store card details
                  </li>
                  <li>
                    <strong>Purchase History:</strong> Products purchased and
                    download history
                  </li>
                  <li>
                    <strong>Communications:</strong> Messages you send us via
                    email or contact forms
                  </li>
                </ul>

                <h2>2. How We Use Your Information</h2>
                <p>We use the information we collect to:</p>
                <ul>
                  <li>Process transactions and deliver purchased products</li>
                  <li>Send transactional emails (receipts, download links)</li>
                  <li>Provide customer support</li>
                  <li>Send marketing communications (with your consent)</li>
                  <li>Improve our products and services</li>
                </ul>

                <h2>3. Information Sharing</h2>
                <p>
                  We do not sell, trade, or rent your personal information to
                  third parties. We may share information with:
                </p>
                <ul>
                  <li>
                    <strong>Payment Processors:</strong> Paddle for secure
                    payment processing
                  </li>
                  <li>
                    <strong>Email Service Providers:</strong> For transactional
                    and marketing emails
                  </li>
                  <li>
                    <strong>Legal Requirements:</strong> If required by law or
                    to protect our rights
                  </li>
                </ul>

                <h2>4. Data Security</h2>
                <p>
                  We implement industry-standard security measures to protect
                  your personal information. However, no method of transmission
                  over the Internet is 100% secure.
                </p>

                <h2>5. Your Rights</h2>
                <p>You have the right to:</p>
                <ul>
                  <li>Access your personal information</li>
                  <li>Correct inaccurate information</li>
                  <li>Request deletion of your data</li>
                  <li>Opt out of marketing communications</li>
                </ul>

                <h2>6. Cookies</h2>
                <p>
                  We use cookies to improve your experience on our website,
                  including remembering your preferences and cart contents.
                </p>

                <h2>7. Contact Us</h2>
                <p>
                  If you have any questions about this Privacy Policy, please
                  contact us at{" "}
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
