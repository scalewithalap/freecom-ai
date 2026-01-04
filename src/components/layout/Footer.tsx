"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Github,
  Youtube,
  Linkedin,
  Twitter,
  Rss,
  ArrowRight,
  CrownIcon,
} from "lucide-react";
import { FooterNewsletterForm } from "@/components/email/FooterNewsletterForm";
import { MinimalOrbs } from "../shared/PageAnimations";
import { Button } from "@/components/ui/button";
import Image from "next/image";

// Footer Navigation Data
const productLinks = [
  { href: "/shop", label: "All Products" },
  { href: "/bundles", label: "Bundles" },
  { href: "/pricing", label: "Pricing" },
  { href: "/shop?category=business", label: "Business" },
  { href: "/shop?category=ai", label: "AI & Tech" },
];

const resourceLinks = [
  { href: "/blog", label: "Blog" },
  { href: "/blog?category=guides", label: "Guides" },
  { href: "/blog?category=templates", label: "Templates" },
  { href: "/blog?category=case-studies", label: "Case Studies" },
];

const companyLinks = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/affiliate", label: "Affiliate Program" },
  { href: "/blog", label: "Changelog", badge: "NEW" },
];

const trustLinks = [
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/refund-policy", label: "Refund Policy" },
  { href: "/contact", label: "Cookie Preferences" },
];

const socialLinks = [
  { href: "https://github.com", icon: Github, label: "GitHub" },
  { href: "https://youtube.com", icon: Youtube, label: "YouTube" },
  { href: "https://linkedin.com", icon: Linkedin, label: "LinkedIn" },
  { href: "https://x.com", icon: Twitter, label: "X / Twitter" },
  { href: "/blog/rss", icon: Rss, label: "RSS Feed" },
];

// Animation Variants
const containerVariants: import("motion/react").Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
};

const itemVariants: import("motion/react").Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

// Footer Link Component
function FooterLink({
  href,
  label,
  badge,
}: {
  href: string;
  label: string;
  badge?: string;
}) {
  return (
    <li>
      <Link href={href} className="footer-link text-sm group">
        <span>{label}</span>
        {badge && (
          <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold bg-[#CB0000] text-white rounded">
            {badge}
          </span>
        )}
        <ArrowRight className="w-3 h-3 footer-link-arrow" />
      </Link>
    </li>
  );
}

// Footer Column Component
function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string; badge?: string }[];
}) {
  return (
    <motion.div variants={itemVariants}>
      <h4 className="footer-column-header">{title}</h4>
      <ul className="space-y-3">
        {links.map((link) => (
          <FooterLink key={link.href + link.label} {...link} />
        ))}
      </ul>
    </motion.div>
  );
}

export function Footer() {
  const currentYear = new Date().getFullYear();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <footer className="relative overflow-hidden w-full" role="contentinfo">
      {/* ===== TOP SECTION: Decision Gate ===== */}
      <section className="relative z-10 border-t border-black/10 section-pastel-gradient">
        <MinimalOrbs />
        <div className="w-[95%] mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-16 md:py-20">
          <motion.div
            className="text-center max-w-3xl mx-auto"
            initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
            whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            {/* Headline */}
            <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold mb-3 tracking-tight">
              Ready to <span className="gradient-text">Kill</span> the{" "}
              <span className="gradient-text">Chaos?</span>
            </h2>

            {/* Sub-headline */}
            <p className="text-[22px] text-black/60 max-w-4xl mx-auto mb-6">
              Stop browsing and start executing. Download the system, install
              the blueprint, and get back to work.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/pricing">
                <Button
                  size="lg"
                  className="bg-[#CB0000] hover:bg-purple-600 border-2 border-[#CB0000] hover:border-purple-600 text-white font-bold text-lg px-8 py-3 rounded-full group transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  Get Premium
                  <CrownIcon className="w-5 h-5" />
                </Button>
              </Link>
              <Link href="/shop">
                <Button
                  size="lg"
                  className="bg-transparent hover:bg-transparent border-2 hover:border-[#CB0000] border-purple-600 hover:text-[#CB0000] text-purple-600 font-bold text-lg px-8 py-3 rounded-full group transition-all duration-300 shadow-lg hover:shadow-xl"
                >
                  Explore Products
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>
      <div className="footer-dark relative overflow-hidden">
        {/* ===== NEWSLETTER SECTION ===== */}
        <section className="relative z-10 py-20 md:py-28 border-b border-white/10 overflow-hidden">
          {/* Decorative Gradient Orbs */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#CB0000]/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 px-4 sm:px-6 lg:px-8 w-[95%] mx-auto max-w-[1440px]">
            <motion.div
              className="text-center"
              initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
            >
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 backdrop-blur-sm text-white/90 text-md font-medium mb-6">
                <Image
                  src="/images/subscribers.png"
                  alt="Subscribers"
                  width={100}
                  height={0}
                />
                Join 5,000+ Entrepreneurs
              </div>

              {/* Headline */}
              <h2 className="flex items-center justify-center gap-3 font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
                <span>Stay Ahead of</span>
                <span className="bg-linear-to-r text-[#f5a623] bg-clip-text">
                  Your Competition.
                </span>
              </h2>

              {/* Subheadline */}
              <p className="text-[22px] text-white max-w-4xl mx-auto mb-6">
                Get weekly insights, proven strategies, and actionable resources
                delivered straight to your inbox. No fluff—just what works.
              </p>

              {/* Newsletter Form */}
              <div className="max-w-[50%] mx-auto">
                <FooterNewsletterForm />
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===== MIDDLE SECTION: The Grid ===== */}
        <section className="relative z-10">
          <div className="px-4 sm:px-6 lg:px-8 pb-8 pt-16 w-[95%] mx-auto max-w-[1440px]">
            {/* Navigation Grid */}
            <motion.div
              className="grid grid-cols-2 md:grid-cols-4 gap-8 lg:gap-12"
              initial={shouldAnimate ? "hidden" : undefined}
              whileInView={shouldAnimate ? "visible" : undefined}
              viewport={{ once: true, amount: 0.1 }}
              variants={containerVariants}
            >
              <FooterColumn title="Products" links={productLinks} />
              <FooterColumn title="Resources" links={resourceLinks} />
              <FooterColumn title="Company" links={companyLinks} />
              <FooterColumn title="Trust and Compliance" links={trustLinks} />
            </motion.div>

            {/* Social & Status Row */}
            <motion.div
              className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mt-10 pt-10 border-t border-white/5"
              initial={shouldAnimate ? { opacity: 0 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1 } : undefined}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              {/* Left Side: Copyright */}
              <p className="text-white/40">
                Copyright {currentYear} © Zero Headache. Execute or die trying.
              </p>
              {/* Right Side: Social Icons */}
              <div className="flex flex-row gap-4">
                {/* Social Icons */}
                <div className="flex items-center gap-2">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="footer-social-icon"
                      aria-label={social.label}
                    >
                      <social.icon className="w-4 h-4" />
                    </a>
                  ))}
                </div>

                {/* Status Badge */}
                <Link href="/system-status" className="status-badge">
                  <span className="status-dot status-dot-green" />
                  <span>All Systems Operational</span>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ===== LARGE BRAND TEXT ===== */}
        <div className="relative h-36 overflow-hidden flex items-end justify-center">
          <motion.span
            className="footer-brand-text whitespace-nowrap"
            initial={shouldAnimate ? { opacity: 0, y: 80 } : undefined}
            whileInView={shouldAnimate ? { opacity: 0.85, y: 12 } : undefined}
            viewport={{ once: true, amount: 0.1 }}
            transition={{
              duration: 0.8,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            ZERO HEADACHE
          </motion.span>
        </div>
      </div>
    </footer>
  );
}
