"use client";

import { useState, useEffect } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import {
  HelpCircle,
  Search,
  ChevronDown,
  ChevronUp,
  Loader2,
  Star,
  User,
  CreditCard,
  Sparkles,
  Download,
  Info,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  HeroOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";

interface FAQ {
  id: string;
  question: string;
  answer: string;
  is_featured: boolean;
  category: {
    id: string;
    name: string;
    slug: string;
    icon: string;
  } | null;
}

interface FAQCategory {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

interface GroupedFAQs {
  category: FAQCategory;
  faqs: FAQ[];
}

// Icon mapping for category icons
const iconMap: Record<string, typeof HelpCircle> = {
  "help-circle": HelpCircle,
  info: Info,
  user: User,
  "credit-card": CreditCard,
  sparkles: Sparkles,
  download: Download,
};

function getIconComponent(iconName: string) {
  return iconMap[iconName] || HelpCircle;
}

export default function FAQPage() {
  const [grouped, setGrouped] = useState<GroupedFAQs[]>([]);
  const [categories, setCategories] = useState<FAQCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  // Fetch FAQs
  useEffect(() => {
    async function fetchFAQs() {
      try {
        const res = await fetch("/api/faqs");
        if (res.ok) {
          const data = await res.json();
          setGrouped(data.grouped || []);
          setCategories(data.categories || []);
        }
      } catch (error) {
        console.error("Error fetching FAQs:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchFAQs();
  }, []);

  // Filter FAQs by search query
  const filteredGrouped = grouped
    .map((group) => ({
      ...group,
      faqs: group.faqs.filter(
        (faq) =>
          faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
          faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((group) => {
      // Filter by active category if selected
      if (activeCategory && group.category.slug !== activeCategory) {
        return false;
      }
      return group.faqs.length > 0;
    });

  // Get featured FAQs
  const featuredFaqs = grouped
    .flatMap((g) => g.faqs)
    .filter((faq) => faq.is_featured);

  // Toggle expanded FAQ
  const toggleExpanded = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <>
      <Header />
      <main className="pt-25 pb-10 min-h-screen glass-page-section">
        {/* Gradient Orbs Background */}
        <HeroOrbs />

        {/* Page Header */}
        <div className="relative z-10 glass-hero-section px-4 sm:px-6 py-2">
          <motion.div
            className="glass-content-card w-[95%] mx-4 sm:mx-6 lg:mx-8 mt-4 mb-4 rounded-2xl max-w-[1440px] xl:mx-auto"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="p-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                      <HelpCircle className="w-5 h-5 text-[#CB0000]" />
                    </div>
                    <h1 className="font-heading gradient-text text-3xl md:text-4xl pb-0.5 font-bold">
                      Frequently Asked Questions
                    </h1>
                  </div>
                  <p className="text-[#1a1a1a]/70 max-w-xl text-lg">
                    Find answers to common questions about our products,
                    subscriptions, AI tools, and more.
                  </p>
                </div>

                {/* Search Bar */}
                <div className="relative w-full md:w-80">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search questions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-white/80 border border-gray-200 rounded-xl text-base focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000] transition-colors"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Category Tabs */}
        {categories.length > 0 && (
          <div className="max-w-[1440px] mx-auto w-[95%] px-4 sm:px-6 lg:px-8 mb-8">
            <motion.div
              className="flex flex-wrap gap-2"
              initial={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              <button
                onClick={() => setActiveCategory(null)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  !activeCategory
                    ? "bg-[#CB0000] text-white shadow-sm"
                    : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => {
                const Icon = getIconComponent(cat.icon);
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.slug)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                      activeCategory === cat.slug
                        ? "bg-[#CB0000] text-white shadow-sm"
                        : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {cat.name}
                  </button>
                );
              })}
            </motion.div>
          </div>
        )}

        {/* Content */}
        <section className="max-w-[1440px] mx-auto w-[95%] px-4 sm:px-6 lg:px-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-10 h-10 text-[#CB0000] animate-spin" />
            </div>
          ) : filteredGrouped.length === 0 ? (
            <div className="glass-content-card p-12 text-center rounded-2xl">
              <HelpCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {searchQuery
                  ? "No matching questions found"
                  : "No FAQs available"}
              </h3>
              <p className="text-gray-500">
                {searchQuery
                  ? "Try adjusting your search terms or browse all categories."
                  : "Check back later for frequently asked questions."}
              </p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="mt-4 text-[#CB0000] hover:underline font-medium"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Featured FAQs (only show when no search/filter) */}
              {!searchQuery && !activeCategory && featuredFaqs.length > 0 && (
                <motion.div
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  transition={{ duration: 0.5, delay: 0.1 }}
                  className="mb-10"
                >
                  <div className="flex items-center gap-2 mb-4">
                    <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                    <h2 className="text-lg font-semibold text-gray-900">
                      Popular Questions
                    </h2>
                  </div>
                  <div className="glass-content-card rounded-2xl overflow-hidden">
                    {featuredFaqs.map((faq) => (
                      <FAQItem
                        key={faq.id}
                        faq={faq}
                        isExpanded={expandedId === faq.id}
                        onToggle={() => toggleExpanded(faq.id)}
                        shouldAnimate={shouldAnimate}
                      />
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Grouped FAQs */}
              <motion.div
                variants={shouldAnimate ? staggerContainer : undefined}
                initial="hidden"
                animate="visible"
                className="space-y-8"
              >
                {filteredGrouped.map((group) => {
                  const Icon = getIconComponent(group.category.icon);
                  return (
                    <motion.div
                      key={group.category.id}
                      variants={shouldAnimate ? cardReveal : undefined}
                      className="glass-content-card rounded-2xl overflow-hidden"
                    >
                      {/* Category Header */}
                      <div className="p-5 border-b border-gray-100 bg-gray-50/60">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                            <Icon className="w-5 h-5 text-[#CB0000]" />
                          </div>
                          <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                              {group.category.name}
                            </h2>
                            <p className="text-sm text-gray-500">
                              {group.faqs.length} question
                              {group.faqs.length !== 1 ? "s" : ""}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* FAQ Items */}
                      <div>
                        {group.faqs.map((faq) => (
                          <FAQItem
                            key={faq.id}
                            faq={faq}
                            isExpanded={expandedId === faq.id}
                            onToggle={() => toggleExpanded(faq.id)}
                            shouldAnimate={shouldAnimate}
                          />
                        ))}
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            </>
          )}
        </section>

        {/* Contact CTA */}
        <section className="max-w-[1440px] mx-auto w-[95%] px-4 sm:px-6 lg:px-8 mt-16">
          <motion.div
            className="glass-cta-section rounded-2xl p-8 md:p-12 text-center"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
              Still have questions?
            </h2>
            <p className="text-gray-600 mb-6 max-w-lg mx-auto">
              Can&apos;t find the answer you&apos;re looking for? Our support
              team is here to help.
            </p>
            <a
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#CB0000] hover:bg-purple-600 text-white font-semibold rounded-xl transition-colors"
            >
              Contact Support
            </a>
          </motion.div>
        </section>
      </main>

      <Footer />
    </>
  );
}

// Individual FAQ Item component
interface FAQItemProps {
  faq: FAQ;
  isExpanded: boolean;
  onToggle: () => void;
  shouldAnimate: boolean;
}

function FAQItem({ faq, isExpanded, onToggle, shouldAnimate }: FAQItemProps) {
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button
        onClick={onToggle}
        className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-gray-50/50 transition-colors group"
        aria-expanded={isExpanded}
      >
        <span className="font-medium text-gray-900 pr-4 group-hover:text-[#CB0000] transition-colors">
          {faq.question}
        </span>
        <span className="shrink-0 w-8 h-8 rounded-full bg-gray-100 group-hover:bg-[#CB0000]/10 flex items-center justify-center transition-colors">
          {isExpanded ? (
            <ChevronUp className="w-4 h-4 text-gray-600 group-hover:text-[#CB0000]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-600 group-hover:text-[#CB0000]" />
          )}
        </span>
      </button>
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={shouldAnimate ? { height: 0, opacity: 0 } : undefined}
            animate={shouldAnimate ? { height: "auto", opacity: 1 } : undefined}
            exit={shouldAnimate ? { height: 0, opacity: 0 } : undefined}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-0 text-gray-600 leading-relaxed whitespace-pre-wrap">
              {faq.answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
