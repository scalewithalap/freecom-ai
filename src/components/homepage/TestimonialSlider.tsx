"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { motion, useReducedMotion, AnimatePresence } from "motion/react";
import { Star, ChevronLeft, ChevronRight, Quote, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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

// Fallback testimonials if API fails
const fallbackTestimonials: Testimonial[] = [
  {
    id: "1",
    name: "Alex Chen",
    avatar: null,
    rating: 5,
    title: "Game Changer for My Business",
    quote:
      "The templates and systems I got from Zero Headache have completely transformed how I run my business. I'm saving 10+ hours every week.",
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
];

export function TestimonialSlider() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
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

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) =>
      prev === testimonials.length - 1 ? 0 : prev + 1
    );
  }, [testimonials.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) =>
      prev === 0 ? testimonials.length - 1 : prev - 1
    );
  }, [testimonials.length]);

  // Auto-advance carousel
  useEffect(() => {
    if (isPaused || testimonials.length === 0) return;

    const interval = setInterval(() => {
      nextSlide();
    }, 5000);

    return () => clearInterval(interval);
  }, [isPaused, testimonials.length, nextSlide]);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      prevSlide();
    } else if (e.key === "ArrowRight") {
      nextSlide();
    }
  };

  if (loading) {
    return (
      <section className="py-20 md:py-28 bg-white">
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin" />
        </div>
      </section>
    );
  }

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section
      className="py-20 md:py-28 bg-white overflow-hidden"
      aria-label="Customer testimonials"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#F5A623]/10 text-[#F5A623] text-sm font-semibold mb-4">
            Customer Love
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-[#070707] mb-6">
            Trusted by Thousands of
            <br />
            <span className="gradient-text">Entrepreneurs</span>
          </h2>
          <p className="text-lg text-[#1a1a1a]/70">
            See what our customers say about their experience with Zero Headache
            products.
          </p>
        </motion.div>

        {/* Testimonial Carousel */}
        <div
          className="relative max-w-4xl mx-auto"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="region"
          aria-label="Testimonials carousel"
        >
          {/* Main Testimonial Card */}
          <div className="glass-card-strong rounded-3xl p-8 md:p-12 relative">
            {/* Quote Icon */}
            <Quote className="absolute top-6 right-6 w-12 h-12 text-[#CB0000]/10" />

            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={shouldAnimate ? { opacity: 0, x: 50 } : undefined}
                animate={{ opacity: 1, x: 0 }}
                exit={shouldAnimate ? { opacity: 0, x: -50 } : undefined}
                transition={{ duration: 0.3 }}
              >
                {/* Stars */}
                <div className="flex items-center gap-1 mb-6">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 ${
                        i < testimonials[currentIndex].rating
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>

                {/* Title */}
                <h3 className="font-heading text-xl md:text-2xl font-bold text-[#070707] mb-4">
                  &ldquo;{testimonials[currentIndex].title}&rdquo;
                </h3>

                {/* Quote */}
                <p className="text-lg md:text-xl text-[#1a1a1a]/70 leading-relaxed mb-8">
                  {testimonials[currentIndex].quote}
                </p>

                {/* Author */}
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex items-center gap-4">
                    {/* Avatar */}
                    <div className="w-14 h-14 rounded-full overflow-hidden bg-linear-to-br from-[#CB0000] to-[#6900FF] flex items-center justify-center text-white font-bold text-lg">
                      {testimonials[currentIndex].avatar ? (
                        <Image
                          src={testimonials[currentIndex].avatar}
                          alt={testimonials[currentIndex].name}
                          width={56}
                          height={56}
                          className="object-cover"
                        />
                      ) : (
                        testimonials[currentIndex].name.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-[#070707]">
                        {testimonials[currentIndex].name}
                      </p>
                      <p className="text-sm text-[#1a1a1a]/60">
                        Purchased: {testimonials[currentIndex].productName}
                      </p>
                    </div>
                  </div>

                  {testimonials[currentIndex].isVerified && (
                    <Badge className="bg-green-100 text-green-700 border-0">
                      Verified Purchase
                    </Badge>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-center gap-4 mt-8">
            <Button
              variant="outline"
              size="icon"
              onClick={prevSlide}
              className="rounded-full border-gray-200 hover:bg-gray-100"
              aria-label="Previous testimonial"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>

            {/* Dots */}
            <div className="flex items-center gap-2">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  className={`w-2.5 h-2.5 rounded-full transition-all duration-300 ${
                    index === currentIndex
                      ? "bg-[#CB0000] w-8"
                      : "bg-gray-300 hover:bg-gray-400"
                  }`}
                  aria-label={`Go to testimonial ${index + 1}`}
                  aria-current={index === currentIndex ? "true" : "false"}
                />
              ))}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={nextSlide}
              className="rounded-full border-gray-200 hover:bg-gray-100"
              aria-label="Next testimonial"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
