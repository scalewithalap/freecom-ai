import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-heading text-4xl font-bold text-[#070707] mb-4">
            Privacy Policy
          </h1>
          <p className="text-gray-500 mb-8">Last updated: December 17, 2024</p>

          <div className="prose prose-lg max-w-none">
            <h2>1. Information We Collect</h2>
            <p>
              We collect information you provide directly to us, such as when
              you create an account, make a purchase, or contact us for support.
            </p>
            <ul>
              <li>
                <strong>Account Information:</strong> Email address, name, and
                password
              </li>
              <li>
                <strong>Payment Information:</strong> Processed securely through
                Stripe; we don&apos;t store card details
              </li>
              <li>
                <strong>Purchase History:</strong> Products purchased and
                download history
              </li>
              <li>
                <strong>Communications:</strong> Messages you send us via email
                or contact forms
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
              We do not sell, trade, or rent your personal information to third
              parties. We may share information with:
            </p>
            <ul>
              <li>
                <strong>Payment Processors:</strong> Stripe for secure payment
                processing
              </li>
              <li>
                <strong>Email Service Providers:</strong> For transactional and
                marketing emails
              </li>
              <li>
                <strong>Legal Requirements:</strong> If required by law or to
                protect our rights
              </li>
            </ul>

            <h2>4. Data Security</h2>
            <p>
              We implement industry-standard security measures to protect your
              personal information. However, no method of transmission over the
              Internet is 100% secure.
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
