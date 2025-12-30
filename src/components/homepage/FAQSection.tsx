"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { ChevronDown, HelpCircle } from "lucide-react";
import {
  staggerContainer,
  fadeInUp,
  accordionContent,
} from "./AnimationVariants";

interface FAQ {
  question: string;
  answer: string;
}

const faqs: FAQ[] = [
  {
    question: "What happens after I purchase a product?",
    answer:
      "After your purchase is confirmed, you'll receive immediate access to download your product. All purchases are available in your account dashboard under 'My Downloads'. You'll also receive a confirmation email with download links.",
  },
  {
    question: "What is your refund policy?",
    answer:
      "Due to the nature of digital products, all sales are final. We encourage you to review product descriptions, previews, and sample content carefully before purchasing. If you experience technical issues accessing your purchase, our support team is here to help resolve them.",
  },
  {
    question: "What's included in the Premium subscription?",
    answer:
      "Premium subscribers get 10% off all purchases, exclusive access to premium-only products, early access to new releases, priority customer support with 24-hour response times, and access to our private community of entrepreneurs.",
  },
  {
    question: "Can I cancel my subscription anytime?",
    answer:
      "Yes! You can cancel your subscription at any time from your account settings. You'll continue to have access to all premium benefits until the end of your current billing period. Any products you've purchased remain yours forever.",
  },
  {
    question: "Do purchased products receive updates?",
    answer:
      "Yes! All digital products include lifetime updates at no additional cost. When we improve or expand a product, you'll receive the updated version automatically in your downloads section.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept all major credit cards (Visa, Mastercard, American Express), PayPal, and Apple Pay through our secure payment processor. All transactions are encrypted and secure.",
  },
  {
    question: "Can I share my purchases with my team?",
    answer:
      "Our individual licenses are for personal use. If you need team access, please check our bundle offerings or contact us for team/enterprise licensing options.",
  },
  {
    question: "How do I get support if I need help?",
    answer:
      "You can reach our support team through the Contact page or by emailing contact@zeroheadache.co. Free users typically receive responses within 48-72 hours, while Premium subscribers get priority support with responses within 24 hours.",
  },
];

export function FAQSection() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  const toggleFAQ = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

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
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-[#070707] mb-6">
            Frequently Asked
            <br />
            <span className="gradient-text">Questions</span>
          </h2>
          <p className="text-lg text-[#1a1a1a]/70">
            Everything you need to know about Zero Headache products and
            services.
          </p>
        </motion.div>

        {/* FAQ Accordion */}
        <motion.div
          className="space-y-4"
          initial={shouldAnimate ? "hidden" : undefined}
          whileInView={shouldAnimate ? "visible" : undefined}
          viewport={{ once: true, amount: 0.1 }}
          variants={staggerContainer}
        >
          {faqs.map((faq, index) => (
            <motion.div
              key={index}
              variants={fadeInUp}
              className="glass-card rounded-xl overflow-hidden"
            >
              <button
                onClick={() => toggleFAQ(index)}
                className="w-full px-6 py-5 text-left flex items-center justify-between hover:bg-gray-50/50 transition-colors focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:ring-inset"
                aria-expanded={expandedIndex === index}
                aria-controls={`faq-answer-${index}`}
              >
                <span className="font-semibold text-[#070707] pr-4">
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
                      <p className="text-[#1a1a1a]/70 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
