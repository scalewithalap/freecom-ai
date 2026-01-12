"use client";

import { FileText } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { siteConfig } from "@/lib/site-config";

const TermsContent = () => (
  <div className="prose prose-slate prose-lg max-w-none">
    <p className="lead">
      Please read these Terms of Service ("Terms") carefully before using the
      {siteConfig.name} website and services.
    </p>

    <h3>1. Acceptance of Terms</h3>
    <p>
      By accessing or using our service, you agree to be bound by these Terms.
      If you disagree with any part of the terms, then you may not access the
      service.
    </p>

    <h3>2. Accounts</h3>
    <p>
      When you create an account with us, you must provide us information that
      is accurate, complete, and current at all times. Failure to do so
      constitutes a breach of the Terms, which may result in immediate
      termination of your account on our service.
    </p>

    <h3>3. Intellectual Property</h3>
    <p>
      The service and its original content, features, and functionality are and
      will remain the exclusive property of {siteConfig.legalName} and its
      licensors. The service is protected by copyright, trademark, and other
      laws.
    </p>

    <h3>4. Links To Other Web Sites</h3>
    <p>
      Our service may contain links to third-party web sites or services that
      are not owned or controlled by {siteConfig.legalName}.
    </p>
    <p>
      {siteConfig.legalName} has no control over, and assumes no responsibility
      for, the content, privacy policies, or practices of any third-party web
      sites or services. You further acknowledge and agree that{" "}
      {siteConfig.legalName} shall not be responsible or liable, directly or
      indirectly, for any damage or loss caused or alleged to be caused by or in
      connection with use of or reliance on any such content, goods or services
      available on or through any such web sites or services.
    </p>

    <h3>5. Termination</h3>
    <p>
      We may terminate or suspend access to our service immediately, without
      prior notice or liability, for any reason whatsoever, including without
      limitation if you breach the Terms.
    </p>

    <h3>6. Limitation of Liability</h3>
    <p>
      In no event shall {siteConfig.legalName}, nor its directors, employees,
      partners, agents, suppliers, or affiliates, be liable for any indirect,
      incidental, special, consequential or punitive damages, including without
      limitation, loss of profits, data, use, goodwill, or other intangible
      losses, resulting from (i) your access to or use of or inability to access
      or use the service; (ii) any conduct or content of any third party on the
      service; (iii) any content obtained from the service; and (iv)
      unauthorized access, use or alteration of your transmissions or content,
      whether based on warranty, contract, tort (including negligence) or any
      other legal theory, whether or not we have been informed of the
      possibility of such damage, and even if a remedy set forth herein is found
      to have failed of its essential purpose.
    </p>

    <h3>7. Disclaimer</h3>
    <p>
      Your use of the service is at your sole risk. The service is provided on
      an "AS IS" and "AS AVAILABLE" basis. The service is provided without
      warranties of any kind, whether express or implied, including, but not
      limited to, implied warranties of merchantability, fitness for a
      particular purpose, non-infringement or course of performance.
    </p>

    <h3>8. Governing Law</h3>
    <p>
      These Terms shall be governed and construed in accordance with the laws of
      California, United States, without regard to its conflict of law
      provisions.
    </p>

    <h3>9. Changes</h3>
    <p>
      We reserve the right, at our sole discretion, to modify or replace these
      Terms at any time. If a revision is material we will try to provide at
      least 30 days notice prior to any new terms taking effect. What
      constitutes a material change will be determined at our sole discretion.
    </p>

    <h3>10. Contact Us</h3>
    <p>If you have any questions about these Terms, please contact us.</p>
  </div>
);

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: FileText, text: "Legal" }}
          title="Terms of"
          gradientTitle="Service"
          description={`The rules of the road for using ${siteConfig.name} services.`}
          floatingElements={[
            {
              content: <FileText className="w-14 h-14 text-purple-500/30" />,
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
            <TermsContent />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
