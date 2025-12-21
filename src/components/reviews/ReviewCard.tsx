"use client";

import Image from "next/image";
import { StarRating } from "./StarRating";
import { Check, Award, Package } from "lucide-react";

export interface Review {
  id: string;
  product_id: string;
  product_name?: string | null;
  user_id: string;
  user_name: string;
  user_avatar: string | null;
  rating: number;
  title: string;
  content: string;
  is_verified_purchase: boolean;
  is_featured: boolean;
  created_at: string;
}

interface ReviewCardProps {
  review: Review;
  variant?: "default" | "featured";
  showProductName?: boolean;
}

export function ReviewCard({
  review,
  variant = "default",
  showProductName = false,
}: ReviewCardProps) {
  const date = new Date(review.created_at).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const initials = review.user_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  if (variant === "featured") {
    return (
      <div className="bg-linear-to-br from-white to-purple-50/30 rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start gap-4">
          <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 bg-linear-to-br from-[#CB0000] to-[#6900FF]">
            {review.user_avatar ? (
              <Image
                src={review.user_avatar}
                alt={review.user_name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white font-bold">
                {initials}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-[#070707]">
                {review.user_name}
              </span>
              {review.is_verified_purchase && (
                <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  <Check className="w-3 h-3" />
                  Verified
                </span>
              )}
              {review.is_featured && (
                <span className="inline-flex items-center gap-1 text-xs text-[#6900FF] bg-[#6900FF]/10 px-2 py-0.5 rounded-full">
                  <Award className="w-3 h-3" />
                  Featured
                </span>
              )}
            </div>
            <StarRating rating={review.rating} size="sm" />
          </div>
        </div>
        {showProductName && review.product_name && (
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
            <Package className="w-3 h-3" />
            Review for:{" "}
            <span className="font-medium text-[#070707]">
              {review.product_name}
            </span>
          </div>
        )}
        <h4 className="font-semibold text-[#070707] mt-4 mb-2">
          {review.title}
        </h4>
        <p className="text-gray-600 text-sm leading-relaxed">
          {review.content}
        </p>
        <p className="text-xs text-gray-400 mt-4">{date}</p>
      </div>
    );
  }

  return (
    <div className="border-b border-gray-100 pb-6 last:border-0">
      <div className="flex items-start gap-4">
        <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 bg-linear-to-br from-[#CB0000] to-[#6900FF]">
          {review.user_avatar ? (
            <Image
              src={review.user_avatar}
              alt={review.user_name}
              fill
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm">
              {initials}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#070707]">
                {review.user_name}
              </span>
              {review.is_verified_purchase && (
                <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  <Check className="w-3 h-3" />
                  Verified
                </span>
              )}
              {review.is_featured && (
                <span className="inline-flex items-center gap-1 text-xs text-[#6900FF] bg-[#6900FF]/10 px-2 py-0.5 rounded-full">
                  <Award className="w-3 h-3" />
                  Featured
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400">{date}</span>
          </div>
          <StarRating rating={review.rating} size="sm" />
          {showProductName && review.product_name && (
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
              <Package className="w-3 h-3" />
              Review for:{" "}
              <span className="font-medium text-[#070707]">
                {review.product_name}
              </span>
            </div>
          )}
          <h4 className="font-medium text-[#070707] mt-3 mb-1">
            {review.title}
          </h4>
          <p className="text-gray-600 text-sm leading-relaxed">
            {review.content}
          </p>
        </div>
      </div>
    </div>
  );
}
