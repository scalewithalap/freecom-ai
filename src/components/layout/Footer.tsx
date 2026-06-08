"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Rss,
  ArrowRight,
} from "lucide-react";
import { Github, Youtube, Linkedin, Twitter } from "@/components/ui/brand-icons";
import { FooterNewsletterForm } from "@/components/email/FooterNewsletterForm";
import Image from "next/image";
import { siteConfig } from "@/lib/site-config";

// Footer Navigation Data
const shopLinks = [
  { href: "/shop", label: "All Products" },
  { href: "/bundles", label: "Bundles", badge: "SAVE" },
  { href: "/pricing", label: "Pricing Plans" },
  { href: "/shop?category=business", label: "Business" },
  { href: "/shop?category=ai", label: "AI & Tech" },
  { href: "/gift", label: "Gift Cards" },
];

const resourceLinks = [
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
  { href: "/blog?category=guides", label: "Guides" },
  { href: "/blog?category=templates", label: "Templates" },
  { href: "/blog?category=case-studies", label: "Case Studies" },
];

const accountLinks = [
  { href: "/login", label: "Sign In" },
  { href: "/signup", label: "Create Account" },
  { href: "/account", label: "My Account" },
  { href: "/cart", label: "Shopping Cart" },
  { href: "/account/downloads", label: "My Downloads" },
];

const companyLinks = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
  { href: "/affiliate", label: "Affiliate Program" },
  { href: "/blog?category=changelog", label: "Changelog", badge: "NEW" },
];

const legalLinks = [
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/terms", label: "Terms of Service" },
  { href: "/legal/refund-policy", label: "Refund Policy" },
  { href: "/unsubscribe", label: "Unsubscribe" },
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
          <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold bg-us-primary text-white rounded">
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
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <footer className="relative overflow-hidden w-full" role="contentinfo">
      <div className="dark-gradient-background relative overflow-hidden">
        {/* ===== NEWSLETTER SECTION ===== */}
        <section className="relative z-10 py-20 md:py-28 border-b border-white/10 overflow-hidden">
          {/* Decorative Gradient Orbs */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-us-primary/20 rounded-full blur-3xl" />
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
            {/* Navigation Grid - 5 Columns */}
            <motion.div
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-10"
              initial={shouldAnimate ? "hidden" : undefined}
              whileInView={shouldAnimate ? "visible" : undefined}
              viewport={{ once: true, amount: 0.1 }}
              variants={containerVariants}
            >
              <FooterColumn title="Shop" links={shopLinks} />
              <FooterColumn title="Resources" links={resourceLinks} />
              <FooterColumn title="Account" links={accountLinks} />
              <FooterColumn title="Company" links={companyLinks} />
              <FooterColumn title="Legal" links={legalLinks} />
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
                {siteConfig.copyright.text} {siteConfig.copyright.tagline}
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
            {siteConfig.name.toUpperCase()}
          </motion.span>
        </div>
      </div>
    </footer>
  );
}
