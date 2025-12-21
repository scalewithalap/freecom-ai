import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-heading text-4xl font-bold text-[#070707] mb-4">
            Terms of Service
          </h1>
          <p className="text-gray-500 mb-8">Last updated: December 17, 2024</p>

          <div className="prose prose-lg max-w-none">
            <h2>1. Acceptance of Terms</h2>
            <p>
              By accessing or using Zero Headache (&ldquo;we,&rdquo;
              &ldquo;our,&rdquo; or &ldquo;us&rdquo;), you agree to be bound by
              these Terms of Service. If you do not agree to these terms, do not
              use our services.
            </p>

            <h2>2. Products and Services</h2>
            <p>
              Zero Headache sells digital products including ebooks, templates,
              courses, and other downloadable materials. All products are
              delivered electronically.
            </p>

            <h2>3. License Grant</h2>
            <p>
              Upon purchase, you are granted a non-exclusive, non-transferable
              license to use the purchased digital products for personal or
              business use. You may not:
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
              through Stripe. By making a purchase, you represent that you have
              the right to use the payment method provided.
            </p>

            <h2>5. Intellectual Property</h2>
            <p>
              All content, including text, graphics, logos, and digital
              products, is the property of Zero Headache and is protected by
              copyright and other intellectual property laws.
            </p>

            <h2>6. User Accounts</h2>
            <p>
              You are responsible for maintaining the confidentiality of your
              account credentials and for all activities that occur under your
              account.
            </p>

            <h2>7. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, Zero Headache shall not be
              liable for any indirect, incidental, special, consequential, or
              punitive damages resulting from your use of our products or
              services.
            </p>

            <h2>8. Disclaimer</h2>
            <p>
              Our products are provided for educational and informational
              purposes only. Results may vary and depend on individual effort,
              business conditions, and other factors. We do not guarantee
              specific outcomes.
            </p>

            <h2>9. Changes to Terms</h2>
            <p>
              We reserve the right to modify these terms at any time. Continued
              use of our services after changes constitutes acceptance of the
              modified terms.
            </p>

            <h2>10. Contact</h2>
            <p>
              For questions about these Terms of Service, contact us at{" "}
              <a
                href="mailto:support@zeroheadache.com"
                className="text-[#CB0000]"
              >
                support@zeroheadache.com
              </a>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
