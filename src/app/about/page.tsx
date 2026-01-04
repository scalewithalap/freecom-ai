"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Target, Zap, Shield, Users, Sparkles } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import {
  HeroOrbs,
  MinimalOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";

export default function AboutPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const values = [
    {
      icon: Target,
      title: "Execution Over Perfection",
      description:
        "We believe in shipping fast, learning faster. Every product is designed to help you take action, not just consume information.",
      gradient: "from-[#CB0000]/10 to-[#FF6B6B]/10",
    },
    {
      icon: Zap,
      title: "Systems Over Motivation",
      description:
        "Motivation fades. Systems compound. Our products are built around sustainable frameworks that work even when you don't feel like it.",
      gradient: "from-purple-600/10 to-[#9B4DFF]/10",
    },
    {
      icon: Shield,
      title: "Quality Over Quantity",
      description:
        "We'd rather create one product that genuinely transforms your workflow than ten products that sit unused in your downloads folder.",
      gradient: "from-[#F5A623]/10 to-[#FFD93D]/10",
    },
    {
      icon: Users,
      title: "Community Over Isolation",
      description:
        "Building alone is hard. We're creating a community of action-takers who support each other on the journey.",
      gradient: "from-[#00C9A7]/10 to-[#00D4AA]/10",
    },
  ];

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 glass-page-section relative min-h-screen">
        <MinimalOrbs />
        {/* Hero Section */}
        <section className="glass-hero-section py-20 relative z-10">
          <HeroOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 glass-card px-4 py-2 rounded-full mb-6">
                <Sparkles className="w-4 h-4 text-[#CB0000]" />
                <span className="text-[#070707] text-sm font-medium">
                  Our Philosophy
                </span>
              </div>
              <h1 className="font-heading text-4xl md:text-6xl font-bold text-[#070707] mb-6">
                The Zero Headache
                <br />
                <span className="gradient-text">Doctrine</span>
              </h1>
              <p className="text-xl text-[#1a1a1a]/70 max-w-2xl mx-auto">
                We exist to eliminate the gap between what you know and what you
                do. No more information overload. No more analysis paralysis.
                Just execution.
              </p>
            </motion.div>
          </div>
        </section>

        {/* Mission Section */}
        <section className="py-20 glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="glass-content-card p-8 md:p-12"
              initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-6">
                Our Mission
              </h2>
              <div className="space-y-6 text-[#1a1a1a]/70 text-lg leading-relaxed">
                <p>
                  The internet is drowning in content. Courses, ebooks,
                  podcasts, newsletters—there&apos;s never been more information
                  available on how to build, grow, and scale a business.
                </p>
                <p>
                  And yet, most entrepreneurs are more stuck than ever. They
                  know what to do. They just don&apos;t do it. The problem
                  isn&apos;t knowledge—it&apos;s execution.
                </p>
                <p className="text-[#070707] font-semibold">
                  Zero Headache exists to solve this.
                </p>
                <p>
                  Every product we create is designed around one question:
                  &ldquo;Will this help someone take action today?&rdquo; If the
                  answer is no, we don&apos;t ship it.
                </p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-20 glass-page-section relative">
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="text-center mb-16"
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                What We Stand For
              </h2>
              <p className="text-[#1a1a1a]/70 max-w-2xl mx-auto">
                These aren&apos;t just nice words on a page. They&apos;re the
                principles that guide every product we create and every decision
                we make.
              </p>
            </motion.div>

            <motion.div
              className="grid md:grid-cols-2 gap-8"
              initial={shouldAnimate ? "hidden" : undefined}
              whileInView={shouldAnimate ? "visible" : undefined}
              viewport={{ once: true, amount: 0.1 }}
              variants={staggerContainer}
            >
              {values.map((value, index) => (
                <motion.div
                  key={index}
                  className="glass-feature-card p-8"
                  variants={cardReveal}
                >
                  <div
                    className={`w-12 h-12 bg-linear-to-br ${value.gradient} rounded-xl flex items-center justify-center mb-4`}
                  >
                    <value.icon className="w-6 h-6 text-[#CB0000]" />
                  </div>
                  <h3 className="font-heading font-bold text-xl text-[#070707] mb-3">
                    {value.title}
                  </h3>
                  <p className="text-[#1a1a1a]/70">{value.description}</p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* The Promise */}
        <section className="py-20 glass-cta-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              className="glass-content-card p-8 md:p-12 text-center"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5 }}
            >
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
                <Shield className="w-8 h-8 text-[#CB0000]" />
              </div>
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-6">
                Our Promise to You
              </h2>
              <p className="text-[#1a1a1a]/70 text-lg mb-8 max-w-2xl mx-auto">
                Every product is battle-tested. Every template is actually used.
                Every framework has been proven in the real world.
              </p>
              <ul className="text-left space-y-4 max-w-md mx-auto mb-8">
                {[
                  "No fluff or filler content",
                  "Action-first, theory-second",
                  "Lifetime updates at no extra cost",
                  "Real support from real people",
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <div className="w-5 h-5 bg-[#CB0000] rounded-full flex items-center justify-center shrink-0">
                      <span className="text-xs text-white">✓</span>
                    </div>
                    <span className="text-[#1a1a1a]/80">{item}</span>
                  </li>
                ))}
              </ul>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-purple-600 text-white font-bold text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group">
                  See Our Products
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
