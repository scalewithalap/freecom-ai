import Link from "next/link";
import { Lock, Mail } from "lucide-react";
import { FooterNewsletterForm } from "@/components/email/FooterNewsletterForm";

const shopLinks = [
  { href: "/shop", label: "All Products" },
  { href: "/bundles", label: "Bundles" },
  { href: "/shop?category=business", label: "Business" },
  { href: "/shop?category=ai", label: "AI & Tech" },
  { href: "/shop?category=mindset", label: "Productivity" },
];

const supportLinks = [
  { href: "/contact", label: "Contact Us" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/account", label: "My Account" },
];

const legalLinks = [
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/refund-policy", label: "Refund Policy" },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-[#0B0B0B] text-white">
      {/* Newsletter Section */}
      <div className="border-b border-gray-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <div className="flex items-center gap-2 justify-center md:justify-start mb-2">
                <Mail className="w-5 h-5 text-[#CB0000]" />
                <h3 className="font-heading font-bold text-lg text-white">
                  Join Our Newsletter
                </h3>
              </div>
              <p className="text-gray-400 text-sm">
                Get exclusive tips, early access, and 10% off your first order.
              </p>
            </div>
            <div className="w-full md:w-auto md:min-w-[320px]">
              <FooterNewsletterForm />
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <Link href="/" className="inline-block mb-4">
              <span className="font-heading text-xl font-black">
                <span className="text-[#CB0000]">ZERO</span>
                <span className="text-white"> HEADACHE</span>
              </span>
            </Link>
            <p className="text-gray-400 text-sm mb-4 leading-relaxed">
              Digital products and resources for entrepreneurs who want to
              eliminate complexity and focus on what matters.
            </p>
            <p className="text-gray-500 text-sm italic">
              &ldquo;Worry Less. Execute Smarter. Grow Faster.&rdquo;
            </p>
          </div>

          {/* Shop Links */}
          <div>
            <h4 className="font-heading font-bold text-white mb-4">Shop</h4>
            <ul className="space-y-2">
              {shopLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-[#CB0000] text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support Links */}
          <div>
            <h4 className="font-heading font-bold text-white mb-4">Support</h4>
            <ul className="space-y-2">
              {supportLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-[#CB0000] text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="font-heading font-bold text-white mb-4">Legal</h4>
            <ul className="space-y-2">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-gray-400 hover:text-[#CB0000] text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Copyright */}
            <p className="text-gray-500 text-sm">
              © {currentYear} Zero Headache. All rights reserved.
            </p>

            {/* Payment Icons / Trust Badges */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-gray-500 text-xs">
                <Lock className="w-4 h-4" />
                <span>Secure Checkout</span>
              </div>

              {/* Payment Method Icons */}
              <div className="flex items-center gap-2">
                {/* Stripe */}
                <div className="bg-gray-800 rounded px-2 py-1 text-xs font-semibold text-white">
                  stripe
                </div>
                {/* PayPal */}
                <div className="bg-gray-800 rounded px-2 py-1 text-xs font-bold">
                  <span className="text-blue-400">Pay</span>
                  <span className="text-blue-300">Pal</span>
                </div>
                {/* Visa */}
                <div className="bg-gray-800 rounded px-2 py-1 text-xs font-bold text-blue-500">
                  VISA
                </div>
                {/* Mastercard */}
                <div className="bg-gray-800 rounded px-2 py-1 text-xs font-bold">
                  <span className="text-red-500">●</span>
                  <span className="text-yellow-500">●</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
