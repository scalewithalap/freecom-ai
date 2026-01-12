"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  Loader2,
  CheckCircleIcon,
  Quote,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/lib/site-config";

interface Testimonial {
  id: string;
  name: string;
  avatar: string | null;
  rating: number;
  title: string;
  quote: string;
  isVerified: boolean;
  productName: string;
  productSlug: string;
  createdAt: string;
}

// Fallback testimonials if API fails (need at least 6 for grid)
const fallbackTestimonials: Testimonial[] = [
  {
    id: "1",
    name: "Alex Chen",
    avatar: null,
    rating: 5,
    title: "Game Changer",
    quote: `The templates and systems I got from this store have completely transformed how I run my business. I'm saving 10+ hours every week.`,
    isVerified: true,
    productName: "Business System Bundle",
    productSlug: "",
    createdAt: new Date().toISOString(),
  },
  {
    id: "2",
    name: "Sarah Miller",
    avatar: null,
    rating: 5,
    title: "Worth Every Penny",
    quote:
      "I was skeptical at first, but the premium membership has already paid for itself multiple times over. The exclusive content is invaluable.",
    isVerified: true,
    productName: "Premium Membership",
    productSlug: "",
    createdAt: new Date().toISOString(),
  },
  {
    id: "3",
    name: "Marcus Johnson",
    avatar: null,
    rating: 5,
    title: "Outstanding Quality",
    quote:
      "The attention to detail in every product is impressive. These aren't just templates – they're complete systems that work.",
    isVerified: true,
    productName: "AI Toolkit",
    productSlug: "",
    createdAt: new Date().toISOString(),
  },
  {
    id: "4",
    name: "Emily Rodriguez",
    avatar: null,
    rating: 5,
    title: "Incredibly Helpful",
    quote: `This has become my go-to resource for business tools. The quality is consistently excellent across all products.`,
    isVerified: true,
    productName: "Prompt Engineering Pro",
    productSlug: "",
    createdAt: new Date().toISOString(),
  },
  {
    id: "5",
    name: "David Kim",
    avatar: null,
    rating: 5,
    title: "Exceeded Expectations",
    quote:
      "I've tried many similar products but these stand out. The systems are well thought out and easy to implement immediately.",
    isVerified: true,
    productName: "Revenue Systems",
    productSlug: "",
    createdAt: new Date().toISOString(),
  },
  {
    id: "6",
    name: "Michelle Thompson",
    avatar: null,
    rating: 5,
    title: "Life Changing",
    quote: `My productivity has doubled since implementing these systems. Can't recommend this platform enough!`,
    isVerified: true,
    productName: "Atomic Execution",
    productSlug: "",
    createdAt: new Date().toISOString(),
  },
];

const CARDS_PER_PAGE = 6;

export function TestimonialSlider() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    try {
      const res = await fetch("/api/testimonials");
      if (res.ok) {
        const data = await res.json();
        if (data.testimonials && data.testimonials.length > 0) {
          setTestimonials(data.testimonials);
        } else {
          setTestimonials(fallbackTestimonials);
        }
      } else {
        setTestimonials(fallbackTestimonials);
      }
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      setTestimonials(fallbackTestimonials);
    } finally {
      setLoading(false);
    }
  };

  // Calculate total pages
  const totalPages = useMemo(
    () => Math.ceil(testimonials.length / CARDS_PER_PAGE),
    [testimonials.length]
  );

  // Get current page testimonials
  const currentTestimonials = useMemo(() => {
    const start = currentPage * CARDS_PER_PAGE;
    return testimonials.slice(start, start + CARDS_PER_PAGE);
  }, [testimonials, currentPage]);

  const nextPage = useCallback(() => {
    setCurrentPage((prev) => (prev === totalPages - 1 ? 0 : prev + 1));
  }, [totalPages]);

  const prevPage = useCallback(() => {
    setCurrentPage((prev) => (prev === 0 ? totalPages - 1 : prev - 1));
  }, [totalPages]);

  // Auto-advance carousel
  useEffect(() => {
    if (isPaused || totalPages <= 1) return;

    const interval = setInterval(() => {
      nextPage();
    }, 8000);

    return () => clearInterval(interval);
  }, [isPaused, totalPages, nextPage]);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      prevPage();
    } else if (e.key === "ArrowRight") {
      nextPage();
    }
  };

  if (loading) {
    return (
      <section className="py-20 md:py-28 bg-linear-to-b from-gray-50 to-white">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-zh-primary animate-spin" />
        </div>
      </section>
    );
  }

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section
      className="py-20 md:py-28 bg-linear-to-b from-gray-50 to-white overflow-hidden"
      aria-label="Customer testimonials"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-[95%] mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-zh-headline mb-6">
            Trusted by Thousands of{" "}
            <span className="span-gradient">Clients</span>
          </h2>
          <p className="text-lg text-(--zh-body)/80 max-w-5xl mx-auto">
            Our mission is to drive progress & enhance the lives of our
            customers by delivering superior products & services that exceed
            expectations. See what our customers say about their experience with
            {siteConfig.name} products.
          </p>
        </motion.div>

        {/* Testimonial Grid */}
        <div
          className="relative"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="region"
          aria-label="Testimonials carousel"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={shouldAnimate ? { opacity: 0, x: 50 } : undefined}
              animate={{ opacity: 1, x: 0 }}
              exit={shouldAnimate ? { opacity: 0, x: -50 } : undefined}
              transition={{ duration: 0.4 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {currentTestimonials.map((testimonial, index) => (
                <TestimonialCard
                  key={testimonial.id}
                  testimonial={testimonial}
                  isTilted={index === 0}
                  shouldAnimate={shouldAnimate}
                  index={index}
                />
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Navigation */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-12">
              <Button
                variant="outline"
                size="icon"
                onClick={prevPage}
                className="rounded-full border-gray-200 hover:bg-gray-100 w-10 h-10"
                aria-label="Previous page"
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>

              {/* Dots */}
              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentPage(index)}
                    className={`h-2.5 rounded-full transition-all duration-300 ${
                      index === currentPage
                        ? "bg-zh-primary w-8"
                        : "bg-gray-300 hover:bg-gray-400 w-2.5"
                    }`}
                    aria-label={`Go to page ${index + 1}`}
                    aria-current={index === currentPage ? "true" : "false"}
                  />
                ))}
              </div>

              <Button
                variant="outline"
                size="icon"
                onClick={nextPage}
                className="rounded-full border-gray-200 hover:bg-gray-100 w-10 h-10"
                aria-label="Next page"
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// Individual Testimonial Card Component
function TestimonialCard({
  testimonial,
  isTilted,
  shouldAnimate,
  index,
}: {
  testimonial: Testimonial;
  isTilted: boolean;
  shouldAnimate: boolean;
  index: number;
}) {
  return (
    <motion.div
      initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      className={`bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300 ${
        isTilted
          ? "lg:-rotate-3 lg:translate-y-2 hover:rotate-0 hover:translate-y-0"
          : ""
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex flex-col truncate">
          {/* Review Title */}
          {testimonial.title && (
            <h5 className="font-semibold text-zh-headline text-lg line-clamp-2 truncate">
              {testimonial.title}
            </h5>
          )}
          {/* Stars */}
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`w-5 h-5 ${
                    i < testimonial.rating
                      ? "text-[#f5a623] fill-[#f5a623]"
                      : "text-gray-300"
                  }`}
                />
              ))}
            </div>
            <p className="text-lg font-semibold text-gray-800">
              {testimonial.rating.toFixed(1)}
            </p>
          </div>
        </div>
        <Quote className="w-12 h-12 text-zh-primary/10" />
      </div>

      <p className="text-gray-800 text-md font-medium leading-relaxed mb-4 line-clamp-4">
        {testimonial.quote}
      </p>
      {/* Author */}
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full overflow-hidden bg-linear-to-br from-zh-primary to-purple-600 flex items-center justify-center text-white font-bold text-2xl shrink-0">
          {testimonial.avatar ? (
            <Image
              src={testimonial.avatar}
              alt={testimonial.name}
              width={45}
              height={45}
              className="object-cover w-full h-full"
            />
          ) : (
            testimonial.name.charAt(0).toUpperCase()
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate flex items-center gap-1.5">
            <p className="font-bold text-zh-headline text-md">
              {testimonial.name}
            </p>
            {testimonial.isVerified && (
              <Badge className="bg-green-50 text-green-700 border-green-500 text-xs">
                <CheckCircleIcon className="w-4 h-4 mr-0.5" /> Verified Review
              </Badge>
            )}
          </div>
          <p className="truncate">
            <span className="text-sm font-medium text-gray-600">
              Purchased:
            </span>{" "}
            {testimonial.productSlug ? (
              <Link
                href={`/product/${testimonial.productSlug}`}
                target="_blank"
                className="text-sm font-semibold text-zh-primary hover:underline"
              >
                {testimonial.productName}
              </Link>
            ) : (
              <span className="text-sm font-semibold text-zh-primary">
                {testimonial.productName}
              </span>
            )}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
