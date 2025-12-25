"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Zap,
  Target,
  TrendingUp,
  Shield,
  Clock,
  Users,
  CheckCircle,
  Star,
  Loader2,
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
import {
  fetchFeaturedProducts,
  fetchBundles,
  type Product,
  type Bundle,
} from "@/lib/data/products";

// Hero Section - ATTENTION (AIDA)
function Hero() {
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
              Trusted by 2,500+ Founders Worldwide
            </span>
          </div>

          {/* Headline */}
          <h1 className="font-heading text-4xl md:text-5xl lg:text-7xl font-black text-white mb-6 leading-tight">
            Stop Overthinking.
            <br />
            <span className="text-[#CB0000]">Start Executing.</span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg md:text-xl text-white/70 max-w-2xl mx-auto mb-10">
            Battle-tested templates, systems, and playbooks that eliminate
            decision fatigue and help you ship faster. Built for founders who
            refuse to stay stuck.
          </p>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/shop">
              <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full transition-all duration-300 transform hover:scale-105">
                Browse Products
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link href="/bundles">
              <Button
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10 font-semibold text-lg px-8 py-6 rounded-full"
              >
                Save 66% with Bundles
              </Button>
            </Link>
          </div>

          {/* Trust Indicators */}
          <div className="flex flex-wrap items-center justify-center gap-8 mt-12 text-white/60">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              <span className="text-sm">2,500+ Happy Customers</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span className="text-sm">Instant Digital Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span className="text-sm">Lifetime Access Guaranteed</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// Problem Agitation Section - INTEREST (AIDA)
function ProblemSection() {
  const problems = [
    {
      icon: Target,
      title: "Paralyzed by Too Many Options?",
      description:
        "You've consumed endless content but still can't take action. Information overload is killing your momentum and burning out your motivation.",
    },
    {
      icon: Clock,
      title: "Wasting Hours on Low-Impact Work?",
      description:
        "Busy but not productive. You're drowning in tasks that don't move the needle while your competition ships and scales.",
    },
    {
      icon: TrendingUp,
      title: "Growing Slowly Without Real Systems?",
      description:
        "Operating on gut instinct means inconsistent results. Without proven frameworks, you're leaving serious money on the table.",
    },
  ];

  return (
    <section className="py-20 bg-linear-to-b from-white to-gray-50">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 bg-red-50 text-[#CB0000] rounded-full text-sm font-semibold mb-4">
            The Reality Check
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Does This Sound Like You?
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Most entrepreneurs stay stuck in an endless loop of learning without
            doing. Here&apos;s what&apos;s really costing you time, money, and
            sanity.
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

// Featured Products Section - DESIRE (AIDA)
function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeaturedProducts()
      .then(setProducts)
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="py-20 bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-12">
          <div>
            <span className="inline-block px-4 py-1.5 bg-purple-50 text-[#6900FF] rounded-full text-sm font-semibold mb-4">
              Proven Resources
            </span>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
              Tools That Actually Get Results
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

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
          </div>
        ) : products.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="text-center text-gray-500 py-12">
            No products available. Check back soon!
          </p>
        )}
      </div>
    </section>
  );
}

// Bundle Promo Section - DESIRE + URGENCY (AIDA)
function BundlePromo() {
  const [bundle, setBundle] = useState<Bundle | null>(null);

  useEffect(() => {
    fetchBundles().then((bundles) => {
      if (bundles.length > 0) {
        setBundle(bundles[0]);
      }
    });
  }, []);

  const bundleFeatures = [
    "Complete library of premium templates & playbooks",
    "Step-by-step implementation guides included",
    "Lifetime access + all future updates FREE",
    "Priority email support when you need help",
    "Exclusive bonuses worth $200+ included",
  ];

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
                Limited Time: Save 66% Today
              </span>
            </span>

            <h2 className="font-heading text-3xl md:text-5xl font-bold text-white mb-6">
              Get Everything.
              <br />
              <span className="text-[#CB0000]">Pay Once. Own Forever.</span>
            </h2>

            <p className="text-white/70 text-lg mb-8">
              Why buy separately when you can unlock the entire vault? The
              Ultimate Bundle gives you every product, every template, and every
              system — at a fraction of the cost. This is how smart founders
              invest.
            </p>

            <ul className="space-y-3 mb-8">
              {bundleFeatures.map((feature, index) => (
                <li
                  key={index}
                  className="flex items-center gap-3 text-white/80"
                >
                  <div className="w-5 h-5 rounded-full bg-[#CB0000] flex items-center justify-center shrink-0">
                    <CheckCircle className="w-3 h-3 text-white" />
                  </div>
                  {feature}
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

            <Link href={`/bundles/${bundle?.slug}`}>
              <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full transition-all duration-300">
                Unlock the Bundle Now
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

// Testimonials Section - SOCIAL PROOF (AIDA)
function Testimonials() {
  const testimonials = [
    {
      quote:
        "I went from idea to launched MVP in 6 weeks instead of 6 months. The playbook paid for itself 100x over.",
      name: "Sarah Chen",
      title: "Founder, TechFlow",
      rating: 5,
    },
    {
      quote:
        "These aren't just templates — they're complete operating systems. My team's productivity doubled overnight.",
      name: "Marcus Johnson",
      title: "Agency CEO",
      rating: 5,
    },
    {
      quote:
        "Finally, resources that respect my time. No fluff, just actionable frameworks I implemented the same day.",
      name: "Emily Rodriguez",
      title: "Creator, 200K+ Audience",
      rating: 5,
    },
  ];

  return (
    <section className="py-20 bg-linear-to-b from-gray-50 to-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-1.5 bg-green-50 text-green-700 rounded-full text-sm font-semibold mb-4">
            Real Results
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Founders Who Took Action
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Join thousands of entrepreneurs who stopped making excuses and
            started making progress. Here&apos;s what they have to say.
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
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    className="w-5 h-5 text-[#F5A623] fill-current"
                  />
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
      question: "How fast will I get access after purchasing?",
      answer:
        "Instantly. The moment your payment processes, you'll receive an email with download links. You can also access everything from your account dashboard 24/7. No waiting, no delays.",
    },
    {
      question: "Are updates included or do I pay extra?",
      answer:
        "All updates are FREE for life. When we improve a product or add new features, you get them automatically. One purchase, lifetime value.",
    },
    {
      question: "What if these don't work for my business?",
      answer:
        "Our products are designed to be universally applicable across industries. However, we recommend reviewing the detailed product descriptions to ensure fit. Due to the digital nature, all sales are final.",
    },
    {
      question: "Do you offer team or bulk licensing?",
      answer:
        "Absolutely! Contact us for team pricing (5+ users) and we'll create a custom package with significant volume discounts. Enterprise solutions available.",
    },
    {
      question: "Can I get support if I'm stuck implementing something?",
      answer:
        "Yes! All purchases include access to our support team via email. Bundle customers get priority support with faster response times.",
    },
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-semibold mb-4">
            Questions Answered
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Everything You Need to Know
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
          <p className="text-gray-600 mb-4">Have a different question?</p>
          <Link href="/contact">
            <Button
              variant="outline"
              className="border-[#070707] text-[#070707] hover:bg-[#070707] hover:text-white font-semibold"
            >
              Contact Our Team
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

// CTA Section - ACTION (AIDA)
function CtaSection() {
  return (
    <section className="py-20 bg-linear-to-br from-[#CB0000] to-[#6900FF]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h2 className="font-heading text-3xl md:text-5xl font-bold text-white mb-6">
          Your Competition Isn&apos;t Waiting.
          <br />
          Why Are You?
        </h2>
        <p className="text-white/80 text-lg mb-10 max-w-2xl mx-auto">
          Every day you delay is a day your competitors pull ahead. Get the
          tools, templates, and systems you need to execute faster — starting
          right now.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/shop">
            <Button className="bg-white text-[#CB0000] hover:bg-gray-100 font-bold text-lg px-8 py-6 rounded-full">
              Start Executing Today
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
          </Link>
          <Link href="/bundles">
            <Button
              variant="outline"
              className="border-white bg-transparent text-white hover:bg-white/10 font-semibold text-lg px-8 py-6 rounded-full"
            >
              Unlock Everything for $97
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <ProblemSection />
        <FeaturedProducts />
        <BundlePromo />
        <Testimonials />
        <FAQ />
        <RecentlyViewedSection type="all" title="Continue Browsing" />
        <CtaSection />
      </main>
      <Footer />
    </>
  );
}
