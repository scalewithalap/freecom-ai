"use client";

import {
  Target,
  Zap,
  Shield,
  Rocket,
  Users,
  ArrowRight,
  Code2,
  Database,
  Globe,
  Cpu,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { Button } from "@/components/ui/button";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { siteConfig } from "@/lib/site-config";

// Values Data
const values = [
  {
    icon: Zap,
    title: "Velocity Over Perfection",
    description:
      "We believe speed is a feature. We build tools that help you move fast and break through barriers.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Target,
    title: "Execution Over Analysis",
    description:
      "Thinking is good. Doing is better. Our ecosystem is designed to minimize friction and maximize output.",
    color: "bg-purple-50 text-purple-600",
  },
  {
    icon: Shield,
    title: "Clarity Over Chaos",
    description:
      "Complexity is the enemy of growth. We strip away the noise to focus on what actually moves the needle.",
    color: "bg-green-50 text-green-600",
  },
];

// Stats Data
const stats = [
  { label: "Active Users", value: "12,000+", icon: Users },
  { label: "API Requests", value: "50M+", icon: Database },
  { label: "Uptime", value: "99.99%", icon: Activity },
  { label: "Countries", value: "85+", icon: Globe },
];

function Activity(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}

// Tech Stack Data
const techStack = [
  { name: "Next.js", icon: Globe },
  { name: "TypeScript", icon: Code2 },
  { name: "Supabase", icon: Database },
  { name: "AI Models", icon: Cpu },
];

export default function AboutPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: Rocket, text: "Our Mission" }}
          title="We Don't Just Sell Tools. We Sell"
          gradientTitle="Velocity"
          description={`${siteConfig.name} exists to remove the friction between ambition and achievement. We build systems that turn chaos into clarity.`}
          primaryCta={{
            text: "Explore Products",
            href: "/shop",
            icon: ArrowRight,
          }}
          floatingElements={[
            {
              content: <Target className="w-14 h-14 text-red-500/30" />,
              position: "top-20 left-[15%]",
              delay: 0,
            },
            {
              content: <Zap className="w-12 h-12 text-yellow-500/30" />,
              position: "bottom-32 right-[10%]",
              delay: 1,
            },
            {
              content: <Shield className="w-10 h-10 text-blue-500/30" />,
              position: "top-40 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto space-y-24 py-12">
          {/* Stats Section (New Insight) */}
          <section>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {stats.map((stat, idx) => (
                <motion.div
                  key={idx}
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="glass-content-card p-6 text-center"
                >
                  <stat.icon className="w-8 h-8 text-zh-primary mx-auto mb-3 opacity-80" />
                  <div className="text-3xl md:text-4xl font-bold text-zh-headline mb-1">
                    {stat.value}
                  </div>
                  <div className="text-gray-500 font-medium text-sm uppercase tracking-wide">
                    {stat.label}
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Manifesto Section */}
          <section className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              viewport={{ once: true }}
              className="glass-content-card p-12 md:p-16 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-linear-to-r from-blue-500 via-purple-500 to-pink-500" />
              <h2 className="text-3xl md:text-5xl font-heading font-bold text-zh-headline mb-8 leading-tight">
                "The gap between{" "}
                <span className="text-purple-600">knowing</span> and{" "}
                <span className="text-zh-primary">doing</span> is where dreams
                go to die."
              </h2>
              <p className="text-xl text-gray-600 leading-relaxed">
                We started {siteConfig.name} because we were tired of tools that
                added more work instead of removing it. We wanted an ecosystem
                that felt like an extension of our own brains—fast, intuitive,
                and relentlessly focused on results.
              </p>
            </motion.div>
          </section>

          {/* Timeline Section (New Insight) */}
          <section className="max-w-5xl mx-auto">
            <div className="text-center mb-16">
              <span className="inline-block px-4 py-1.5 rounded-full bg-blue-100 text-blue-700 font-bold text-sm tracking-wide uppercase mb-4">
                Our Journey
              </span>
              <h2 className="text-4xl font-heading font-bold text-zh-headline">
                The Path to Zero
              </h2>
            </div>

            <div className="relative border-l-2 border-dashed border-gray-200 ml-4 md:ml-1/2 space-y-12">
              {[
                {
                  year: "2023",
                  title: "The Problem",
                  text: "We realized most 'productivity' tools were actually procrastination traps. We started building internal scripts to automate the mundane.",
                },
                {
                  year: "2024",
                  title: "The Platform",
                  text: `We packaged our internal tools into a cohesive platform. ${siteConfig.name} v1 launched to a closed beta of 50 power users.`,
                },
                {
                  year: "2025",
                  title: "The Ecosystem",
                  text: "We expanded into AI, Content, and Commerce. Thousands of users joined the movement to reclaim their time.",
                },
                {
                  year: "Now",
                  title: "The Future",
                  text: "We are building the operating system for the next generation of high-velocity entrepreneurs.",
                },
              ].map((item, idx) => (
                <motion.div
                  key={idx}
                  initial={
                    shouldAnimate
                      ? { opacity: 0, x: idx % 2 === 0 ? -20 : 20 }
                      : undefined
                  }
                  whileInView={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                  viewport={{ once: true }}
                  className={`relative md:w-1/2 ${idx % 2 === 0 ? "md:left-0 md:text-right md:pr-12" : "md:left-1/2 md:pl-12"} ml-8 md:ml-0`}
                >
                  <div
                    className={`absolute top-0 ${idx % 2 === 0 ? "md:-right-3 -left-3" : "-left-3"} w-6 h-6 rounded-full bg-zh-primary border-4 border-white shadow-md`}
                  />
                  <div className="bg-white/60 p-6 rounded-xl border border-white/50 shadow-sm backdrop-blur-sm hover:shadow-md transition-shadow">
                    <span className="text-zh-primary font-bold text-lg mb-2 block">
                      {item.year}
                    </span>
                    <h3 className="text-xl font-bold text-zh-headline mb-2">
                      {item.title}
                    </h3>
                    <p className="text-gray-600">{item.text}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Values Grid */}
          <section>
            <div className="text-center mb-16">
              <span className="inline-block px-4 py-1.5 rounded-full bg-purple-100 text-purple-700 font-bold text-sm tracking-wide uppercase mb-4">
                Core Principles
              </span>
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-zh-headline">
                How We Operate
              </h2>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {values.map((value, idx) => (
                <motion.div
                  key={idx}
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="glass-content-card p-8 hover:-translate-y-2 transition-transform duration-300"
                >
                  <div
                    className={`w-14 h-14 rounded-2xl ${value.color} flex items-center justify-center mb-6`}
                  >
                    <value.icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-bold text-zh-headline mb-4">
                    {value.title}
                  </h3>
                  <p className="text-gray-600 leading-relaxed">
                    {value.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Tech Stack (New Insight) */}
          <section className="py-12 border-y border-gray-100 bg-white/30 backdrop-blur-sm -mx-4 md:-mx-8 px-4 md:px-8">
            <div className="text-center mb-8">
              <h3 className="text-lg font-bold text-gray-400 uppercase tracking-widest">
                Powered By Modern Tech
              </h3>
            </div>
            <div className="flex flex-wrap justify-center gap-8 md:gap-16 opacity-70 grayscale hover:grayscale-0 transition-all duration-500">
              {techStack.map((tech, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 text-xl font-bold text-gray-600"
                >
                  <tech.icon className="w-8 h-8" />
                  {tech.name}
                </div>
              ))}
            </div>
          </section>

          {/* Team / Community CTA */}
          <section className="glass-page-section rounded-3xl p-12 md:p-20 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-linear-to-br from-zh-primary/5 via-transparent to-purple-600/5" />

            <div className="relative z-10 max-w-3xl mx-auto">
              <Users className="w-16 h-16 text-purple-600 mx-auto mb-6" />
              <h2 className="text-4xl md:text-5xl font-heading font-bold text-zh-headline mb-6">
                Join the High-Performance Network
              </h2>
              <p className="text-xl text-gray-600 mb-10">
                Thousands of entrepreneurs, creators, and builders use Zero
                Headache to execute faster. Are you ready to level up?
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/pricing">
                  <Button
                    size="lg"
                    className="h-14 px-8 text-lg bg-zh-primary hover:bg-zh-primary-hover text-white rounded-full font-bold shadow-xl shadow-zh-primary/20"
                  >
                    Get Started Now
                  </Button>
                </Link>
                <Link href="/contact">
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-14 px-8 text-lg border-2 border-gray-300 hover:border-gray-900 text-gray-700 hover:text-gray-900 rounded-full font-bold"
                  >
                    Talk to Sales
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
