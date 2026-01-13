"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { HelpCircle, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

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

export interface FAQSectionProps {
  /** Filter FAQs by category slug (e.g., "billing", "accounts") */
  category?: string;
  /** Maximum number of FAQs to display */
  limit?: number;
  /** Display variant: full (with glass card), compact (minimal), inline (no container) */
  variant?: "full" | "compact" | "inline";
  /** Show section title */
  showTitle?: boolean;
  /** Custom title text */
  title?: string;
  /** Show category labels on each FAQ */
  showCategories?: boolean;
  /** Show "View all FAQs" link */
  showViewAll?: boolean;
  /** Only show featured FAQs */
  featuredOnly?: boolean;
  /** Custom container classes */
  className?: string;
}

/**
 * Reusable FAQ Section Component
 *
 * Fetches and displays FAQs from the database. Can be filtered by category,
 * limited to a number of entries, and styled in different variants.
 *
 * @example
 * ```tsx
 * // Show all FAQs
 * <FAQSection />
 *
 * // Filter by category
 * <FAQSection category="billing" />
 *
 * // Compact variant with limit
 * <FAQSection variant="compact" limit={5} />
 *
 * // Custom title and featured only
 * <FAQSection title="Common Questions" featuredOnly limit={3} />
 * ```
 */
export function FAQSection({
  category,
  limit,
  variant = "full",
  showTitle = true,
  title = "Frequently Asked Questions",
  showCategories = false,
  showViewAll = true,
  featuredOnly = false,
  className = "",
}: FAQSectionProps) {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  useEffect(() => {
    async function fetchFAQs() {
      try {
        // Build URL with query params
        const params = new URLSearchParams();
        if (category) params.set("category", category);
        if (limit) params.set("limit", limit.toString());
        if (featuredOnly) params.set("featured", "true");

        const url = `/api/faqs${params.toString() ? `?${params.toString()}` : ""}`;
        const res = await fetch(url);

        if (!res.ok) {
          throw new Error("Failed to fetch FAQs");
        }

        const data = await res.json();
        let faqList = data.faqs || [];

        // Apply limit if not already applied by API
        if (limit && faqList.length > limit) {
          faqList = faqList.slice(0, limit);
        }

        setFaqs(faqList);
      } catch (err) {
        console.error("Error fetching FAQs:", err);
        setError("Unable to load FAQs");
      } finally {
        setLoading(false);
      }
    }

    fetchFAQs();
  }, [category, limit, featuredOnly]);

  // Loading state
  if (loading) {
    return (
      <div className={`flex items-center justify-center py-12 ${className}`}>
        <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={`text-center py-8 text-gray-500 ${className}`}>
        {error}
      </div>
    );
  }

  // Empty state
  if (faqs.length === 0) {
    return null; // Don't render anything if no FAQs
  }

  // Render based on variant
  const content = (
    <>
      {/* Title */}
      {showTitle && (
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-us-primary" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-gray-900">
              {title}
            </h2>
          </div>
          {showViewAll && (
            <Link
              href="/faq"
              className="text-sm text-us-primary hover:underline font-medium"
            >
              View all →
            </Link>
          )}
        </div>
      )}

      {/* FAQ List */}
      {variant === "inline" ? (
        <InlineAccordion
          faqs={faqs}
          showCategories={showCategories}
          shouldAnimate={shouldAnimate}
        />
      ) : (
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq) => (
            <AccordionItem
              key={faq.id}
              value={faq.id}
              className="border-b border-gray-100 last:border-0"
            >
              <AccordionTrigger className="py-4 hover:no-underline group">
                <div className="text-left pr-4">
                  <span className="font-medium text-gray-900 group-hover:text-us-primary transition-colors">
                    {faq.question}
                  </span>
                  {showCategories && faq.category && (
                    <span className="ml-2 text-xs text-gray-400 font-normal">
                      ({faq.category.name})
                    </span>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 leading-relaxed whitespace-pre-wrap">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </>
  );

  // Apply container styling based on variant
  if (variant === "full") {
    return (
      <motion.div
        initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
        whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className={`glass-content-card rounded-2xl p-6 md:p-8 ${className}`}
      >
        {content}
      </motion.div>
    );
  }

  if (variant === "compact") {
    return (
      <motion.div
        initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
        whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className={`bg-white rounded-xl border border-gray-200 p-5 ${className}`}
      >
        {content}
      </motion.div>
    );
  }

  // Inline variant - no container
  return <div className={className}>{content}</div>;
}

// Inline accordion with custom animation (not using Radix)
interface InlineAccordionProps {
  faqs: FAQ[];
  showCategories: boolean;
  shouldAnimate: boolean;
}

function InlineAccordion({
  faqs,
  showCategories,
  shouldAnimate,
}: InlineAccordionProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      {faqs.map((faq) => {
        const isExpanded = expandedId === faq.id;
        return (
          <div
            key={faq.id}
            className="border border-gray-200 rounded-lg overflow-hidden"
          >
            <button
              onClick={() => setExpandedId(isExpanded ? null : faq.id)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
              aria-expanded={isExpanded}
            >
              <span className="font-medium text-gray-900 pr-4">
                {faq.question}
                {showCategories && faq.category && (
                  <span className="ml-2 text-xs text-gray-400 font-normal">
                    ({faq.category.name})
                  </span>
                )}
              </span>
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-400 shrink-0" />
              )}
            </button>
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={
                    shouldAnimate ? { height: 0, opacity: 0 } : undefined
                  }
                  animate={
                    shouldAnimate ? { height: "auto", opacity: 1 } : undefined
                  }
                  exit={shouldAnimate ? { height: 0, opacity: 0 } : undefined}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-4 pb-4 pt-0 text-gray-600 text-sm leading-relaxed whitespace-pre-wrap border-t border-gray-100">
                    <div className="pt-3">{faq.answer}</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}

export default FAQSection;
