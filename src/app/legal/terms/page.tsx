"use client";

import { motion, useReducedMotion } from "motion/react";
import { FileText, Scale, BookOpen } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { MinimalOrbs } from "@/components/shared/PageAnimations";

export default function TermsPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pb-20">
        {/* Internal Hero Section */}
        <InternalHeroSection
          badge={{ icon: FileText, text: "Legal" }}
          title="Terms of"
          gradientTitle="Service"
          description="Last updated: December 17, 2024"
          floatingElements={[
            {
              content: <FileText className="w-12 h-12 text-gray-400/20" />,
              position: "top-20 left-[10%]",
              delay: 0,
            },
            {
              content: <Scale className="w-14 h-14 text-indigo-400/20" />,
              position: "bottom-20 right-[15%]",
              delay: 1,
            },
            {
              content: <BookOpen className="w-8 h-8 text-blue-400/20" />,
              position: "top-40 right-[25%]",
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
