"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { ChevronDown, HelpCircle, Loader2 } from "lucide-react";
import {
  staggerContainer,
  fadeInUp,
  accordionContent,
} from "./AnimationVariants";
import Link from "next/link";
import { siteConfig } from "@/lib/site-config";

interface FAQ {
  id: string;
  question: string;
  answer: string;
  is_featured: boolean;
}

export function FAQSection() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setIsMounted(true);

    // Fetch FAQs from API
    async function fetchFAQs() {
      try {
        const res = await fetch("/api/faqs?limit=8");
        if (res.ok) {
          const data = await res.json();
          setFaqs(data.faqs || []);
        }
      } catch (error) {
        console.error("Error fetching FAQs:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchFAQs();
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  const toggleFAQ = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  // Don't render if no FAQs
  if (!loading && faqs.length === 0) {
    return null;
  }

  return (
    <section
      className="py-20 md:py-28 bg-white"
      aria-label="Frequently asked questions"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center mb-12"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gray-100 text-gray-700 text-sm font-semibold mb-4">
            <HelpCircle className="w-4 h-4" />
            Got Questions?
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-us-headline mb-6">
            Frequently Asked
            <br />
            <span className="gradient-text">Questions</span>
          </h2>
          <p className="text-lg text-(--us-body)/70">
            Everything you need to know about {siteConfig.name} products and
            services.
          </p>
        </motion.div>

        {/* FAQ Accordion */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
          </div>
        ) : (
          <motion.div
            className="space-y-4"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {faqs.map((faq, index) => (
              <motion.div
                key={faq.id}
                variants={fadeInUp}
                className="glass-card rounded-xl overflow-hidden"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full px-6 py-5 text-left flex items-center justify-between hover:bg-gray-50/50 transition-colors focus:outline-none focus:ring-2 focus:ring-us-primary/20 focus:ring-inset"
                  aria-expanded={expandedIndex === index}
                  aria-controls={`faq-answer-${index}`}
                >
                  <span className="font-semibold text-us-headline pr-4">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-300 ${
                      expandedIndex === index ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {expandedIndex === index && (
                    <motion.div
                      id={`faq-answer-${index}`}
                      initial="collapsed"
                      animate="expanded"
                      exit="collapsed"
                      variants={shouldAnimate ? accordionContent : undefined}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5">
                        <p className="text-(--us-body)/70 leading-relaxed">
                          {faq.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* View All Link */}
        <motion.div
          className="text-center mt-8"
          initial={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true }}
          transition={{ duration: 0.3, delay: 0.2 }}
        >
          <Link
            href="/faq"
            className="inline-flex items-center gap-2 text-us-primary hover:text-purple-600 font-semibold transition-colors"
          >
            View all FAQs →
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
