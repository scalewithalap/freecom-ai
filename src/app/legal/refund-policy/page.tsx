"use client";

import { Info, RotateCcw } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { siteConfig } from "@/lib/site-config";

const RefundContent = () => (
  <div className="prose prose-slate prose-lg max-w-none">
    <div className="bg-amber-50 border-l-4 border-amber-500 p-6 my-8 rounded-r-lg">
      <h4 className="text-amber-800 m-0 font-bold mb-2 flex items-center gap-2">
        <Info className="w-5 h-5" />
        Important Notice Regarding Digital Products
      </h4>
      <p className="text-amber-700 m-0">
        Due to the nature of digital goods, all sales are generally considered
        final once a download link has been generated or access has been
        granted.
      </p>
    </div>

    <h3>1. Digital Products</h3>
    <p>
      We stand behind our products and your satisfaction with them is important
      to us. However, because our products are digital goods delivered via
      Internet download, we generally offer no refunds.
    </p>
    <p>
      If you change your mind about your purchase and you have not downloaded
      our product, we will happily issue you a refund upon your request.
    </p>
    <p>
      Refund requests made after you have downloaded our product are handled on
      a case-by-case basis and are issued at our sole discretion. Refund
      requests, if any, must be made within thirty (30) days of your original
      purchase.
    </p>

    <h3>2. Subscription Services</h3>
    <p>
      You may cancel your subscription at any time. If you cancel, you will
      continue to have access to the subscription service through the end of
      your current billing period.
    </p>
    <p>
      We do not provide refunds or credits for any partial-month subscription
      periods or unwatched content.
    </p>

    <h3>3. Exceptional Circumstances</h3>
    <p>We may honor requests for the refund on the following reasons:</p>
    <ul>
      <li>
        <strong>Non-delivery of the product:</strong> Due to some mailing issues
        of your e-mail provider or your own mail server you might not receive a
        delivery e-mail from us. In this case, we recommend contacting us for
        assistance.
      </li>
      <li>
        <strong>Download issues:</strong> You have problems that prevent you
        from downloading the product. I recommend that you contact our support
        team for specialized assistance.
      </li>
      <li>
        <strong>Major defects:</strong> Although all the products are thoroughly
        tested before release, unexpected errors may occur. Such issues must be
        reported to our technical support team for approval.
      </li>
    </ul>

    <h3>4. Contact Support</h3>
    <p>
      If you feel that your purchase qualifies for a refund, please contact our
      support team at {siteConfig.email.support}. Please include your order
      number and a detailed explanation of why you are requesting a refund.
    </p>
  </div>
);

export default function RefundPolicyPage() {
  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: RotateCcw, text: "Legal" }}
          title="Refund"
          gradientTitle="Policy"
          description="Fair and transparent policies for digital products and services."
          floatingElements={[
            {
              content: <RotateCcw className="w-14 h-14 text-orange-500/30" />,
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
            <RefundContent />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
