"use client";

import { Shield } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { siteConfig } from "@/lib/site-config";

// Privacy content - keeping it hardcoded but properly styled
const PrivacyContent = () => (
  <div className="prose prose-slate prose-lg max-w-none">
    <p className="lead">
      At {siteConfig.name}, we are committed to protecting your privacy. This
      Privacy Policy explains how we collect, use, and safeguard your
      information when you visit our website or use our services.
    </p>

    <h3>1. Information We Collect</h3>
    <p>
      We collect information that you provide directly to us, such as when you
      create an account, make a purchase, or contact our support team. This may
      include your name, email address, payment information, and any other
      details you choose to provide.
    </p>
    <p>
      We also automatically collect certain information about your device and
      usage patterns when you visit our site, including your IP address, browser
      type, and pages visited.
    </p>

    <h3>2. How We Use Your Information</h3>
    <p>We use the information we collect to:</p>
    <ul>
      <li>Provide, maintain, and improve our services</li>
      <li>Process transactions and send related information</li>
      <li>Send you technical notices, updates, and support messages</li>
      <li>Respond to your comments, questions, and requests</li>
      <li>Communicate with you about products, services, and events</li>
      <li>Monitor and analyze trends, usage, and activities</li>
    </ul>

    <h3>3. Data Security</h3>
    <p>
      We implement appropriate technical and organizational measures to protect
      your personal information against unauthorized access, alteration,
      disclosure, or destruction. However, no method of transmission over the
      Internet or electronic storage is 100% secure.
    </p>

    <h3>4. Cookies and Tracking</h3>
    <p>
      We use cookies and similar tracking technologies to track the activity on
      our service and hold certain information. You can instruct your browser to
      refuse all cookies or to indicate when a cookie is being sent.
    </p>

    <h3>5. Third-Party Services</h3>
    <p>
      We may share your information with third-party vendors, service providers,
      contractors, or agents who perform services for us or on our behalf and
      require access to such information to do that work.
    </p>

    <h3>6. Your Rights</h3>
    <p>
      Depending on your location, you may have certain rights regarding your
      personal information, such as the right to access, correct, or delete your
      data. Please contact us if you wish to exercise these rights.
    </p>

    <h3>7. Changes to This Policy</h3>
    <p>
      We may update our Privacy Policy from time to time. We will notify you of
      any changes by posting the new Privacy Policy on this page.
    </p>

    <h3>8. Contact Us</h3>
    <p>
      If you have any questions about this Privacy Policy, please contact us at
      {siteConfig.email.privacy}.
    </p>
  </div>
);

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: Shield, text: "Legal" }}
          title="Privacy"
          gradientTitle="Policy"
          description="Transparency is one of our core values. Here's how we handle your data."
          floatingElements={[
            {
              content: <Shield className="w-14 h-14 text-blue-500/30" />,
              position: "top-20 right-[15%]",
              delay: 0,
            },
          ]}
        />

        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto pb-20">
          <div className="max-w-4xl mx-auto glass-content-card p-10 md:p-16">
            <div className="mb-8 pb-8 border-b border-gray-100">
              <p className="text-sm text-gray-500 uppercase tracking-widest font-semibold">
                Last Updated: January 2026
              </p>
            </div>
            <PrivacyContent />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
