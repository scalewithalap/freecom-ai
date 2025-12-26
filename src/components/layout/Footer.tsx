"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Mail, Lock, ArrowRight, Sparkles } from "lucide-react";
import { FooterNewsletterForm } from "@/components/email/FooterNewsletterForm";
import {
  MinimalOrbs,
  fadeInUp,
  staggerContainer,
} from "@/components/shared/PageAnimations";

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
  { href: "/blog", label: "Blog" },
  { href: "/account", label: "My Account" },
];

const legalLinks = [
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/refund-policy", label: "Refund Policy" },
];

export function Footer() {
  const currentYear = new Date().getFullYear();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <footer className="glass-footer-light relative" role="contentinfo">
      {/* Subtle gradient orbs */}
      <MinimalOrbs />

      {/* Newsletter Section */}
      <div className="relative z-10 border-b border-gray-200/60">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <motion.div
            className="glass-content-card rounded-2xl p-8 md:p-10"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
              <div className="text-center lg:text-left max-w-md">
                <div className="flex items-center gap-2 justify-center lg:justify-start mb-3">
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-[#CB0000]" />
                  </div>
                  <h3 className="font-heading font-bold text-xl text-[#070707]">
                    Get Exclusive Insights
                  </h3>
                </div>
                <p className="text-[#1a1a1a]/70">
                  Join 5,000+ entrepreneurs receiving actionable tips, early
                  access to new products, and 10% off your first order.
                </p>
              </div>
              <div className="w-full lg:w-auto lg:min-w-[380px]">
                <FooterNewsletterForm />
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Main Footer Content */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12"
          initial={shouldAnimate ? "hidden" : undefined}
          whileInView={shouldAnimate ? "visible" : undefined}
          viewport={{ once: true, amount: 0.1 }}
          variants={staggerContainer}
        >
          {/* Brand Column */}
          <motion.div variants={fadeInUp} className="lg:col-span-1">
            <Link href="/" className="inline-block mb-4 group">
              <span className="font-heading text-xl font-black">
                <span className="text-[#CB0000] group-hover:text-[#6900FF] transition-colors">
                  ZERO
                </span>
                <span className="text-[#070707]"> HEADACHE</span>
              </span>
            </Link>
            <p className="text-[#1a1a1a]/70 text-sm mb-4 leading-relaxed">
              Premium digital products and battle-tested systems for
              entrepreneurs who want to eliminate complexity and accelerate
              growth.
            </p>
            <p className="text-[#1a1a1a]/50 text-sm italic">
              &ldquo;Worry Less. Execute Smarter. Grow Faster.&rdquo;
            </p>
          </motion.div>

          {/* Shop Links */}
          <motion.div variants={fadeInUp}>
            <h4 className="font-heading font-bold text-[#070707] mb-4">Shop</h4>
            <ul className="space-y-2.5">
              {shopLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#1a1a1a]/70 hover:text-[#CB0000] text-sm transition-colors inline-flex items-center gap-1 group"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-3 h-3 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Support Links */}
          <motion.div variants={fadeInUp}>
            <h4 className="font-heading font-bold text-[#070707] mb-4">
              Support
            </h4>
            <ul className="space-y-2.5">
              {supportLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#1a1a1a]/70 hover:text-[#CB0000] text-sm transition-colors inline-flex items-center gap-1 group"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-3 h-3 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Legal Links */}
          <motion.div variants={fadeInUp}>
            <h4 className="font-heading font-bold text-[#070707] mb-4">
              Legal
            </h4>
            <ul className="space-y-2.5">
              {legalLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-[#1a1a1a]/70 hover:text-[#CB0000] text-sm transition-colors inline-flex items-center gap-1 group"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-3 h-3 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </div>

      {/* Bottom Bar */}
      <div className="relative z-10 border-t border-gray-200/60">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <motion.div
            className="flex flex-col md:flex-row items-center justify-between gap-4"
            initial={shouldAnimate ? { opacity: 0 } : undefined}
            whileInView={shouldAnimate ? { opacity: 1 } : undefined}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {/* Copyright */}
            <p className="text-[#1a1a1a]/50 text-sm">
              © {currentYear} Zero Headache. All rights reserved.
            </p>

            {/* Payment Icons / Trust Badges */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 text-[#1a1a1a]/50 text-xs">
                <Lock className="w-4 h-4" />
                <span>Secure Checkout</span>
              </div>

              {/* Payment Method Icons */}
              <div className="flex items-center gap-2">
                {/* Stripe */}
                <div className="glass-badge rounded px-2.5 py-1 text-xs font-semibold text-[#6772E5]">
                  stripe
                </div>
                {/* PayPal */}
                <div className="glass-badge rounded px-2.5 py-1 text-xs font-bold">
                  <span className="text-[#003087]">Pay</span>
                  <span className="text-[#009CDE]">Pal</span>
                </div>
                {/* Visa */}
                <div className="glass-badge rounded px-2.5 py-1 text-xs font-bold text-[#1A1F71]">
                  VISA
                </div>
                {/* Mastercard */}
                <div className="glass-badge rounded px-2.5 py-1 text-xs font-bold flex items-center gap-0.5">
                  <span className="text-[#EB001B]">●</span>
                  <span className="text-[#F79E1B]">●</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </footer>
  );
}
