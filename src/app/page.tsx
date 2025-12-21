"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Zap,
  Target,
  TrendingUp,
  Shield,
  Clock,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductCard } from "@/components/products/ProductCard";
import { RecentlyViewedSection } from "@/components/products/RecentlyViewedSection";
import { getFeaturedProducts, getBundles } from "@/lib/data/products";

// CMS Content type
interface CMSContent {
  hero_headline?: string;
  hero_subheadline?: string;
  hero_cta_text?: string;
  hero_cta_link?: string;
  testimonials?: Array<{
    name: string;
    title: string;
    quote: string;
    rating: number;
  }>;
}

// Hero Section
function Hero({ cmsContent }: { cmsContent: CMSContent }) {
  // Use CMS content or fallback to defaults
  const headline =
    cmsContent.hero_headline || "Digital Products for Ambitious Minds";
  const subheadline =
    cmsContent.hero_subheadline ||
    "Premium digital products that eliminate complexity. Ebooks, templates, and systems designed for founders who value execution over perfection.";
  const ctaText = cmsContent.hero_cta_text || "Browse Products";
  const ctaLink = cmsContent.hero_cta_link || "/shop";

  return (
    <section className="relative bg-[#0B0B0B] pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
      {/* Background Gradient Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-1/2 -right-1/4 w-[800px] h-[800px] rounded-full bg-[#CB0000]/10 blur-3xl" />
        <div className="absolute -bottom-1/2 -left-1/4 w-[600px] h-[600px] rounded-full bg-[#6900FF]/10 blur-3xl" />
      </div>

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full border border-white/20 mb-8">
            <Zap className="w-4 h-4 text-[#F5A623]" />
            <span className="text-sm text-white/90 font-medium">
              Digital Resources for Entrepreneurs
            </span>
          </div>

          {/* Headline - Dynamic from CMS */}
          <h1 className="font-heading text-4xl md:text-5xl lg:text-7xl font-black text-white mb-6 leading-tight">
            {headline}
          </h1>

          {/* Subheadline - Dynamic from CMS */}
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto mb-10">
            {subheadline}
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href={ctaLink}>
              <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full transition-all duration-300 transform hover:scale-105">
                {ctaText}
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/bundles">
              <Button
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10 font-semibold text-lg px-8 py-6 rounded-full"
              >
                View Bundles
              </Button>
            </Link>
          </div>

          {/* Trust Indicators */}
          <div className="flex flex-wrap items-center justify-center gap-8 mt-12 text-white/60">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              <span className="text-sm">2,500+ Customers</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span className="text-sm">Instant Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span className="text-sm">Lifetime Access</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Problem Agitation Section
function ProblemSection() {
  const problems = [
    {
      icon: Target,
      title: "Drowning in Information",
      description:
        "You've read 100 books but still feel stuck. Information overload without implementation frameworks.",
    },
    {
      icon: Clock,
      title: "Wasting Time on Low-Leverage Tasks",
      description:
        "Busy ≠ Productive. Most founders spend 80% of time on tasks that don't move the needle.",
    },
    {
      icon: TrendingUp,
      title: "No Systems, No Scale",
      description:
        "Flying by instinct instead of proven systems means you're leaving money and growth on the table.",
    },
  ];

  return (
    <section className="py-20 bg-linear-to-b from-white to-gray-50">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 bg-red-50 text-[#CB0000] rounded-full text-sm font-semibold mb-4">
            The Problem
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Sound Familiar?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Most entrepreneurs are trapped in a cycle of consumption without
            execution. Here&apos;s what&apos;s really holding you back.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {problems.map((problem, index) => (
            <div
              key={index}
              className="bg-white p-8 rounded-2xl border border-gray-100 hover:border-[#CB0000]/20 hover:shadow-lg transition-all duration-300"
            >
              <div className="w-14 h-14 bg-red-50 rounded-xl flex items-center justify-center mb-6">
                <problem.icon className="w-7 h-7 text-[#CB0000]" />
              </div>
              <h3 className="font-heading font-bold text-xl text-[#070707] mb-3">
                {problem.title}
              </h3>
              <p className="text-gray-600">{problem.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// Featured Products Section
function FeaturedProducts() {
  const products = getFeaturedProducts();

  return (
    <section className="py-20 bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-12">
          <div>
            <span className="inline-block px-4 py-1.5 bg-purple-50 text-[#6900FF] rounded-full text-sm font-semibold mb-4">
              Featured Products
            </span>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
              Resources That Actually Work
            </h2>
          </div>
          <Link
            href="/shop"
            className="mt-4 md:mt-0 inline-flex items-center text-[#CB0000] font-semibold hover:text-[#6900FF] transition-colors"
          >
            View All Products
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.slice(0, 4).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}

// Bundle Promo Section
function BundlePromo() {
  const bundle = getBundles()[0];

  return (
    <section className="py-20 bg-[#0B0B0B] relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-linear-to-l from-[#CB0000]/10 to-transparent" />
        <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-linear-to-tr from-[#6900FF]/10 to-transparent" />
      </div>

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Content */}
          <div>
            <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5A623]/20 rounded-full mb-6">
              <Zap className="w-4 h-4 text-[#F5A623]" />
              <span className="text-sm text-[#F5A623] font-semibold">
                Save 66% with Bundle
              </span>
            </span>

            <h2 className="font-heading text-3xl md:text-5xl font-bold text-white mb-6">
              Get Everything.
              <br />
              <span className="text-[#CB0000]">Pay Once.</span>
            </h2>

            <p className="text-white/70 text-lg mb-8">
              The Zero Headache Ultimate Bundle includes all 7 products plus
              exclusive bonuses. One purchase. Lifetime access. Maximum value.
            </p>

            <ul className="space-y-3 mb-8">
              {bundle?.whatYouGet.slice(0, 5).map((item, index) => (
                <li
                  key={index}
                  className="flex items-center gap-3 text-white/80"
                >
                  <div className="w-5 h-5 rounded-full bg-[#CB0000] flex items-center justify-center shrink-0">
                    <span className="text-white text-xs">✓</span>
                  </div>
                  {item}
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-4 mb-8">
              <div>
                <span className="font-heading text-4xl md:text-5xl font-bold text-white">
                  ${bundle?.price}
                </span>
                <span className="text-white/40 line-through ml-3 text-xl">
                  ${bundle?.originalPrice}
                </span>
              </div>
            </div>

            <Link href={`/product/${bundle?.slug}`}>
              <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full transition-all duration-300">
                Get the Bundle
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>

          {/* Visual */}
          <div className="relative hidden lg:block">
            <div className="relative w-full aspect-square">
              {/* Floating Product Cards Effect */}
              <div className="absolute top-0 left-0 w-48 h-64 bg-linear-to-br from-white/10 to-white/5 rounded-2xl backdrop-blur transform -rotate-12 hover:rotate-0 transition-transform duration-500" />
              <div className="absolute top-20 right-0 w-48 h-64 bg-linear-to-br from-[#CB0000]/20 to-[#CB0000]/10 rounded-2xl backdrop-blur transform rotate-12 hover:rotate-0 transition-transform duration-500" />
              <div className="absolute bottom-10 left-1/4 w-56 h-72 bg-linear-to-br from-[#6900FF]/20 to-[#6900FF]/10 rounded-2xl backdrop-blur transform rotate-6 hover:rotate-0 transition-transform duration-500" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Testimonials Section
function Testimonials({ cmsContent }: { cmsContent: CMSContent }) {
  // Default testimonials as fallback
  const defaultTestimonials = [
    {
      quote:
        "The MVP Playbook saved me 3 months of trial and error. Shipped my product in 6 weeks.",
      name: "Sarah Chen",
      title: "Founder, TechStartup",
      rating: 5,
    },
    {
      quote:
        "Finally, AI tools that make sense for business. Worth 10x the price.",
      name: "Marcus Johnson",
      title: "Agency Owner",
      rating: 5,
    },
    {
      quote:
        "The Notion templates transformed how I organize my entire business. Game changer.",
      name: "Emily Rodriguez",
      title: "Content Creator",
      rating: 5,
    },
  ];

  // Use CMS testimonials if available, otherwise use defaults
  const testimonials =
    cmsContent.testimonials && cmsContent.testimonials.length > 0
      ? cmsContent.testimonials
      : defaultTestimonials;

  return (
    <section className="py-20 bg-linear-to-b from-gray-50 to-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 bg-green-50 text-green-700 rounded-full text-sm font-semibold mb-4">
            Testimonials
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Trusted by Entrepreneurs
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Join thousands of founders who have leveled up their execution game.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-white p-8 rounded-2xl border border-gray-100 hover:shadow-lg transition-all duration-300"
            >
              {/* Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(testimonial.rating || 5)].map((_, i) => (
                  <svg
                    key={i}
                    className="w-5 h-5 text-[#F5A623]"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>

              <p className="text-gray-700 mb-6 italic">
                &ldquo;{testimonial.quote}&rdquo;
              </p>

              <div>
                <p className="font-semibold text-[#070707]">
                  {testimonial.name}
                </p>
                <p className="text-sm text-gray-500">{testimonial.title}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// FAQ Section
function FAQ() {
  const faqs = [
    {
      question: "How do I access my products after purchase?",
      answer:
        "Immediately after payment, you'll receive an email with download links. You can also access all your purchases from your account dashboard anytime.",
    },
    {
      question: "Are these products available in other languages?",
      answer:
        "Currently, all products are available in English only. We're working on translations for major languages.",
    },
    {
      question: "What's your refund policy?",
      answer:
        "Due to the digital nature of our products, all sales are final. We encourage you to read product descriptions carefully before purchasing.",
    },
    {
      question: "Do you offer team or enterprise pricing?",
      answer:
        "Yes! Contact us for custom pricing on team licenses for 5+ users. We offer significant discounts for bulk purchases.",
    },
    {
      question: "Will I get updates to products I've purchased?",
      answer:
        "Absolutely. All product purchases include lifetime updates at no extra cost. When we improve a product, you get the new version automatically.",
    },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-semibold mb-4">
            FAQ
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Frequently Asked Questions
          </h2>
        </div>

        <Accordion type="single" collapsible className="space-y-4">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="bg-gray-50 rounded-xl border-0 px-6"
            >
              <AccordionTrigger className="text-left font-semibold text-[#070707] hover:text-[#CB0000] hover:no-underline py-5">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-gray-600 pb-5">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <div className="text-center mt-10">
          <p className="text-gray-600 mb-4">Still have questions?</p>
          <Link href="/contact">
            <Button
              variant="outline"
              className="border-[#070707] text-[#070707] hover:bg-[#070707] hover:text-white font-semibold"
            >
              Contact Support
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

// CTA Section
function CtaSection() {
  return (
    <section className="py-20 bg-linear-to-br from-[#CB0000] to-[#6900FF]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="font-heading text-3xl md:text-5xl font-bold text-white mb-6">
          Ready to Level Up?
        </h2>
        <p className="text-white/80 text-lg mb-10 max-w-2xl mx-auto">
          Stop consuming. Start executing. Get the tools and frameworks you need
          to build, launch, and scale—without the headache.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/shop">
            <Button className="bg-white text-[#CB0000] hover:bg-gray-100 font-bold text-lg px-8 py-6 rounded-full">
              Shop Products
            </Button>
          </Link>
          <Link href="/bundles">
            <Button
              variant="outline"
              className="border-white bg-transparent text-white hover:bg-white/10 font-semibold text-lg px-8 py-6 rounded-full"
            >
              Get the Bundle
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [cmsContent, setCmsContent] = useState<CMSContent>({});

  // Fetch CMS content on mount
  useEffect(() => {
    fetch("/api/cms/content")
      .then((res) => res.json())
      .then((data) => {
        if (data && !data.error) {
          setCmsContent(data);
        }
      })
      .catch((err) => console.error("Failed to fetch CMS content:", err));
  }, []);

  return (
    <>
      <Header />
      <main>
        <Hero cmsContent={cmsContent} />
        <ProblemSection />
        <FeaturedProducts />
        <BundlePromo />
        <Testimonials cmsContent={cmsContent} />
        <FAQ />
        <RecentlyViewedSection type="all" title="Continue Browsing" />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}

