"use client";

import { useState, useEffect, Suspense } from "react";
import {
  Search,
  ChevronDown,
  MessageCircle,
  HelpCircle,
  FileText,
  CreditCard,
  Settings,
  Zap,
  BookOpen,
  LifeBuoy,
  AlertTriangle,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { MinimalOrbs } from "@/components/shared/PageAnimations";

// Knowledge Hub Data
const knowledgeHub = [
  {
    icon: Zap,
    title: "Getting Started",
    desc: "Account setup & first steps",
    color: "bg-yellow-50 text-yellow-600",
  },
  {
    icon: CreditCard,
    title: "Billing & Plans",
    desc: "Invoices, upgrades, refunds",
    color: "bg-green-50 text-green-600",
  },
  {
    icon: Settings,
    title: "Account Settings",
    desc: "Profile, security, preferences",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: BookOpen,
    title: "API Documentation",
    desc: "Developer resources & keys",
    color: "bg-purple-50 text-purple-600",
  },
];

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string | { id: string; name: string; slug: string };
}

function FAQPageContent() {
  const [searchQuery, setSearchQuery] = useState("");
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [activeCategory, setActiveCategory] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  useEffect(() => {
    async function fetchFAQs() {
      try {
        const res = await fetch("/api/faqs");
        if (res.ok) {
          const data = await res.json();
          setFaqs(data.faqs || []);
        }
      } catch (error) {
        console.error("Failed to fetch FAQs", error);
      } finally {
        setLoading(false);
      }
    }
    fetchFAQs();
  }, []);

  // Extract category names, handling both string and object formats
  const getCategoryName = (
    cat: string | { name?: string; slug?: string }
  ): string => {
    if (typeof cat === "string") return cat;
    return cat?.name || cat?.slug || "general";
  };

  const categories = [
    "all",
    ...Array.from(new Set(faqs.map((f) => getCategoryName(f.category)))),
  ];

  const filteredFaqs = faqs.filter((faq) => {
    const matchesSearch =
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      activeCategory === "all" ||
      getCategoryName(faq.category) === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: HelpCircle, text: "Help Center" }}
          title="Clarity is"
          gradientTitle="Power."
          description="Find answers fast. Search our database or browse by category to get back to building."
          primaryCta={{
            text: "Contact Support",
            href: "/contact",
            icon: MessageCircle,
          }}
          floatingElements={[
            {
              content: <Search className="w-14 h-14 text-blue-500/30" />,
              position: "top-20 left-[15%]",
              delay: 0,
            },
            {
              content: <HelpCircle className="w-12 h-12 text-purple-500/30" />,
              position: "bottom-32 right-[10%]",
              delay: 1,
            },
            {
              content: <FileText className="w-10 h-10 text-green-500/30" />,
              position: "top-40 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto pb-20 space-y-20">
          {/* Knowledge Hub (New Insight) */}
          <section className="max-w-6xl mx-auto">
            <div className="grid md:grid-cols-4 gap-6">
              {knowledgeHub.map((hub, idx) => (
                <motion.div
                  key={idx}
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="glass-content-card p-6 hover:border-zh-primary/30 transition-colors group"
                >
                  <div
                    className={`w-12 h-12 rounded-xl ${hub.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                  >
                    <hub.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-zh-headline mb-1">
                    {hub.title}
                  </h3>
                  <p className="text-sm text-gray-500">{hub.desc}</p>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Search & FAQ List */}
          <section className="max-w-4xl mx-auto">
            <div className="relative mb-12">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <Input
                type="text"
                placeholder="Search for answers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg bg-white/50 border-gray-200 focus-visible:ring-purple-600/50 rounded-2xl shadow-sm"
              />
            </div>

            {/* Categories */}
            <div className="flex flex-wrap gap-2 justify-center mb-12">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-medium capitalize transition-all",
                    activeCategory === cat
                      ? "bg-zh-primary text-white shadow-md shadow-zh-primary/25"
                      : "bg-white/50 text-gray-600 hover:bg-white hover:text-zh-primary"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* FAQ Items */}
            <div className="space-y-4">
              {loading ? (
                // Skeleton Loader
                [1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-20 bg-gray-100/50 rounded-2xl animate-pulse"
                  />
                ))
              ) : filteredFaqs.length > 0 ? (
                filteredFaqs.map((faq) => (
                  <motion.div
                    key={faq.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={cn(
                      "glass-content-card overflow-hidden transition-all duration-300",
                      expandedId === faq.id ? "ring-2 ring-purple-100" : ""
                    )}
                  >
                    <button
                      onClick={() =>
                        setExpandedId(expandedId === faq.id ? null : faq.id)
                      }
                      className="w-full flex items-center justify-between p-6 text-left"
                    >
                      <span className="font-bold text-lg text-zh-headline pr-4">
                        {faq.question}
                      </span>
                      <span
                        className={cn(
                          "w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center shrink-0 transition-transform duration-300",
                          expandedId === faq.id
                            ? "rotate-180 bg-purple-100 text-purple-600"
                            : "text-gray-400"
                        )}
                      >
                        <ChevronDown className="w-5 h-5" />
                      </span>
                    </button>
                    <AnimatePresence>
                      {expandedId === faq.id && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          <div className="px-6 pb-6 text-gray-600 leading-relaxed border-t border-gray-100 pt-4">
                            {faq.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-20 text-gray-500">
                  <p>No results found for "{searchQuery}"</p>
                  <Button
                    variant="link"
                    onClick={() => setSearchQuery("")}
                    className="text-zh-primary"
                  >
                    Clear search
                  </Button>
                </div>
              )}
            </div>
          </section>

          {/* Troubleshooting (New Insight) */}
          <section className="bg-white/40 backdrop-blur-md rounded-3xl p-10 border border-white/40 max-w-5xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <LifeBuoy className="w-8 h-8 text-zh-primary" />
              <h2 className="text-2xl font-bold text-zh-headline">
                Quick Fixes
              </h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              <div className="space-y-3">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" />
                  Login Issues
                </h3>
                <ul className="text-sm text-gray-600 space-y-2 pl-6 list-disc">
                  <li>Check your spam folder for magic links</li>
                  <li>Clear browser cache & cookies</li>
                  <li>Ensure checking correct email</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-red-500" />
                  Payment Failed
                </h3>
                <ul className="text-sm text-gray-600 space-y-2 pl-6 list-disc">
                  <li>Verify card funds available</li>
                  <li>Check billing address match</li>
                  <li>Try a different browser</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h3 className="font-bold text-gray-800 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  Slow Performance
                </h3>
                <ul className="text-sm text-gray-600 space-y-2 pl-6 list-disc">
                  <li>Disable VPN/Proxy</li>
                  <li>Check internet connection</li>
                  <li>Update browser to latest version</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="text-center py-10">
            <p className="text-gray-500 mb-4">
              Still stuck? We're here to help.
            </p>
            <Link href="/contact">
              <Button
                size="lg"
                className="rounded-full px-8 bg-zh-primary hover:bg-zh-primary-hover text-white font-bold shadow-lg shadow-zh-primary/20"
              >
                Contact Support
              </Button>
            </Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function FAQPage() {
  return (
    <Suspense fallback={null}>
      <FAQPageContent />
    </Suspense>
  );
}
