"use client";

import { useState } from "react";
import { Star, Check, Filter, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ReviewSortOption = "recent" | "helpful" | "highest" | "lowest";

export type ReviewFilterRating = 0 | 1 | 2 | 3 | 4 | 5; // 0 = all

interface ReviewFiltersProps {
  totalReviews: number;
  averageRating: number;
  ratingDistribution: Record<number, number>;
  sortBy: ReviewSortOption;
  filterRating: ReviewFilterRating;
  verifiedOnly: boolean;
  onSortChange: (sort: ReviewSortOption) => void;
  onFilterRatingChange: (rating: ReviewFilterRating) => void;
  onVerifiedOnlyChange: (verified: boolean) => void;
}

export function ReviewFilters({
  totalReviews,
  averageRating,
  ratingDistribution,
  sortBy,
  filterRating,
  verifiedOnly,
  onSortChange,
  onFilterRatingChange,
  onVerifiedOnlyChange,
}: ReviewFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);

  const sortOptions: { value: ReviewSortOption; label: string }[] = [
    { value: "recent", label: "Most Recent" },
    { value: "helpful", label: "Most Helpful" },
    { value: "highest", label: "Highest Rating" },
    { value: "lowest", label: "Lowest Rating" },
  ];

  // Calculate percentages for rating bars
  const getPercentage = (count: number) =>
    totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex flex-wrap items-start gap-6 p-4 bg-gray-50 rounded-xl">
        {/* Average Rating */}
        <div className="text-center">
          <p className="text-4xl font-bold text-zh-headline">
            {averageRating.toFixed(1)}
          </p>
          <div className="flex items-center justify-center gap-0.5 my-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= Math.round(averageRating)
                    ? "text-[#F5A623] fill-current"
                    : "text-gray-300"
                }`}
              />
            ))}
          </div>
          <p className="text-sm text-gray-500">{totalReviews} reviews</p>
        </div>

        {/* Rating Distribution */}
        <div className="flex-1 min-w-[200px] space-y-1.5">
          {[5, 4, 3, 2, 1].map((rating) => {
            const count = ratingDistribution[rating] || 0;
            const percentage = getPercentage(count);
            const isActive = filterRating === rating;

            return (
              <button
                key={rating}
                onClick={() =>
                  onFilterRatingChange(
                    isActive ? 0 : (rating as ReviewFilterRating)
                  )
                }
                className={`w-full flex items-center gap-2 text-sm group ${
                  isActive ? "font-medium" : ""
                }`}
              >
                <span className="w-4 text-right text-gray-600">{rating}</span>
                <Star className="w-3.5 h-3.5 text-[#F5A623] fill-current" />
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      isActive
                        ? "bg-zh-primary"
                        : "bg-[#F5A623] group-hover:bg-zh-primary"
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-10 text-right text-gray-500">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Sort Dropdown */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            Sort: {sortOptions.find((o) => o.value === sortBy)?.label}
            <ChevronDown className="w-4 h-4" />
          </Button>

          {showFilters && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-lg shadow-lg border z-10">
              {sortOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => {
                    onSortChange(option.value);
                    setShowFilters(false);
                  }}
                  className={`w-full px-4 py-2 text-left text-sm hover:bg-gray-50 first:rounded-t-lg last:rounded-b-lg ${
                    sortBy === option.value
                      ? "text-zh-primary font-medium"
                      : "text-gray-700"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Verified Purchase Filter */}
        <button
          onClick={() => onVerifiedOnlyChange(!verifiedOnly)}
          className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-full border transition-colors ${
            verifiedOnly
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
          }`}
        >
          <Check className="w-4 h-4" />
          Verified Purchases Only
        </button>

        {/* Active Rating Filter Badge */}
        {filterRating > 0 && (
          <button
            onClick={() => onFilterRatingChange(0)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-full bg-zh-primary/10 text-zh-primary border border-zh-primary/20"
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            {filterRating} Star Only
            <span className="ml-1">×</span>
          </button>
        )}

        {/* Clear All Filters */}
        {(filterRating > 0 || verifiedOnly || sortBy !== "recent") && (
          <button
            onClick={() => {
              onFilterRatingChange(0);
              onVerifiedOnlyChange(false);
              onSortChange("recent");
            }}
            className="text-sm text-gray-500 hover:text-zh-primary underline"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
