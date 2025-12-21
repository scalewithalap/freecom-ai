import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

export default function RefundPolicyPage() {
  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h1 className="font-heading text-4xl font-bold text-[#070707] mb-4">
            Refund Policy
          </h1>
          <p className="text-gray-500 mb-8">Last updated: December 17, 2024</p>

          <div className="prose prose-lg max-w-none">
            <div className="p-6 bg-amber-50 border border-amber-200 rounded-xl mb-8">
              <h3 className="text-amber-900 font-bold mt-0">
                Important Notice
              </h3>
              <p className="text-amber-800 mb-0">
                Due to the digital nature of our products,{" "}
                <strong>all sales are final</strong>. Once a purchase is
                complete and download access is granted, we cannot offer
                refunds.
              </p>
            </div>

            <h2>Why No Refunds?</h2>
            <p>
              Our products are digital downloads that are instantly accessible
              after purchase. Unlike physical goods, digital products cannot be
              &ldquo;returned&rdquo; in any meaningful way—once you&apos;ve
              downloaded and accessed the content, the value has been
              transferred.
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
              <li>Contact us if you have any questions before purchasing</li>
            </ul>

            <h2>Exceptions</h2>
            <p>
              We may consider refunds in the following exceptional
              circumstances:
            </p>
            <ul>
              <li>
                <strong>Technical Issues:</strong> If you experience technical
                problems accessing your purchase that we cannot resolve
              </li>
              <li>
                <strong>Duplicate Purchases:</strong> If you accidentally
                purchase the same product twice
              </li>
              <li>
                <strong>Incorrect Product:</strong> If you receive a different
                product than what was ordered
              </li>
            </ul>
            <p>
              In these cases, please contact us within 7 days of purchase at{" "}
              <a
                href="mailto:support@zeroheadache.com"
                className="text-[#CB0000]"
              >
                support@zeroheadache.com
              </a>{" "}
              with your order details and a description of the issue.
            </p>

            <h2>Subscriptions</h2>
            <p>For All Access subscription members:</p>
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
              If you have questions about this policy or need assistance, please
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
