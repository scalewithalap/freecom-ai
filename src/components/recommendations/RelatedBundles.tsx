"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, ChevronLeft, ChevronRight, Star, Gift } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { Button } from "@/components/ui/button";

interface Bundle {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  image_url?: string;
  featured?: boolean;
}

interface RelatedBundlesProps {
  bundleId: string;
  title?: string;
}

export function RelatedBundles({
  bundleId,
  title = "You Might Also Like",
}: RelatedBundlesProps) {
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrollPosition, setScrollPosition] = useState(0);
  const { addItem, isInCart } = useCartStore();

  useEffect(() => {
    async function fetchBundles() {
      try {
        const res = await fetch(
          `/api/recommendations?type=relatedBundles&bundleId=${bundleId}&limit=4`
        );
        const data = await res.json();
        setBundles(data.bundles || []);
      } catch (error) {
        console.error("Error fetching related bundles:", error);
      } finally {
        setLoading(false);
      }
    }

    if (bundleId) {
      fetchBundles();
    }
  }, [bundleId]);

  const handleAddToCart = (bundle: Bundle) => {
    addItem({
      id: bundle.id,
      slug: bundle.slug,
      name: bundle.name,
      description: "",
      shortDescription: bundle.short_description || "",
      price: bundle.price,
      originalPrice: undefined,
      paddlePriceId: "",
      category: "bundle",
      categoryLabel: "Bundle",
      format: "bundle",
      formatLabel: "Bundle",
      image: bundle.image_url || "",
      featured: bundle.featured || false,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: [],
      faq: [],
      downloadUrl: "",
    });
  };

  if (loading || bundles.length === 0) {
    return null;
  }

  const scroll = (direction: "left" | "right") => {
    const container = document.getElementById("related-bundles-scroll");
    if (container) {
      const scrollAmount = 300;
      const newPosition =
        direction === "left"
          ? scrollPosition - scrollAmount
          : scrollPosition + scrollAmount;
      container.scrollTo({ left: newPosition, behavior: "smooth" });
      setScrollPosition(newPosition);
    }
  };

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading text-2xl font-bold text-[#070707] flex items-center gap-3">
          <span className="w-2 h-8 bg-linear-to-b from-[#6900FF] to-[#CB0000] rounded-full" />
          {title}
        </h2>
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        id="related-bundles-scroll"
        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {bundles.map((bundle) => {
          const inCart = isInCart(bundle.id);
          return (
            <div
              key={bundle.id}
              className="shrink-0 w-[280px] bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg transition-all snap-start"
            >
              <Link href={`/bundles/${bundle.slug}`}>
                <div className="relative aspect-video bg-gray-100">
                  {bundle.image_url ? (
                    <Image
                      src={bundle.image_url}
                      alt={bundle.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Package className="w-10 h-10 text-gray-300" />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 bg-purple-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Gift className="w-3 h-3" />
                    Bundle
                  </span>
                  {bundle.featured && (
                    <span className="absolute top-2 right-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                      <Star className="w-3 h-3 fill-current" />
                      Featured
                    </span>
                  )}
                </div>
              </Link>
              <div className="p-4">
                <Link href={`/bundles/${bundle.slug}`}>
                  <h3 className="font-heading font-bold text-[#070707] hover:text-[#6900FF] transition-colors line-clamp-2 text-sm">
                    {bundle.name}
                  </h3>
                </Link>
                <p className="text-xs text-gray-500 line-clamp-2 mt-1">
                  {bundle.short_description}
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <span className="font-heading font-bold text-[#CB0000]">
                    ${bundle.price}
                  </span>
                </div>
                <Button
                  onClick={() => handleAddToCart(bundle)}
                  size="sm"
                  className={`w-full mt-3 text-sm ${
                    inCart
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-[#6900FF] hover:bg-[#CB0000]"
                  }`}
                >
                  {inCart ? "In Cart" : "Add Bundle to Cart"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
