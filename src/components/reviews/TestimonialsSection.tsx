"use client";

import { useState } from "react";
import { ReviewCard, Review } from "./ReviewCard";
import { StarRating } from "./StarRating";
import { MessageSquare, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const REVIEWS_PER_PAGE = 5;

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

interface TestimonialsSectionProps {
  reviews: Review[];
  stats: ReviewStats | null;
  featuredOnly?: boolean;
  showProductName?: boolean;
}

export function TestimonialsSection({
  reviews,
  stats,
  featuredOnly = false,
  showProductName = false,
}: TestimonialsSectionProps) {
  const [currentPage, setCurrentPage] = useState(1);

  // Sort reviews: featured first, then by date
  const sortedReviews = [...reviews].sort((a, b) => {
    // Featured reviews come first
    if (a.is_featured && !b.is_featured) return -1;
    if (!a.is_featured && b.is_featured) return 1;
    // Then sort by date (newest first)
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const displayReviews = featuredOnly
    ? sortedReviews.filter((r) => r.is_featured)
    : sortedReviews;

  // Pagination calculations
  const totalPages = Math.ceil(displayReviews.length / REVIEWS_PER_PAGE);
  const startIndex = (currentPage - 1) * REVIEWS_PER_PAGE;
  const endIndex = startIndex + REVIEWS_PER_PAGE;
  const paginatedReviews = displayReviews.slice(startIndex, endIndex);

  // Handle page changes
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      // Scroll to top of reviews section
      document
        .getElementById("testimonials-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (displayReviews.length === 0) {
    return null;
  }

  return (
    <section id="testimonials-section" className="mt-10">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Header with Stats */}
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-3 mb-4">
            <span className="w-1 h-8 bg-linear-to-b from-zh-primary to-purple-600 rounded-full" />
            <h2 className="font-heading text-2xl font-bold text-zh-headline">
              Customer Reviews
            </h2>
          </div>

          {stats && stats.totalReviews > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-6 mt-4">
              {/* Overall Rating */}
              <div className="flex items-center gap-4">
                <div className="text-center">
                  <div className="text-4xl font-bold text-zh-headline">
                    {stats.averageRating.toFixed(1)}
                  </div>
                  <StarRating rating={stats.averageRating} size="md" />
                  <p className="text-sm text-gray-500 mt-1">
                    {stats.totalReviews}{" "}
                    {stats.totalReviews === 1 ? "review" : "reviews"}
                  </p>
                </div>
              </div>

              {/* Rating Distribution */}
              <div className="flex-1 space-y-1">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count =
                    stats.ratingDistribution[
                      star as keyof typeof stats.ratingDistribution
                    ];
                  const percentage =
                    stats.totalReviews > 0
                      ? (count / stats.totalReviews) * 100
                      : 0;
                  return (
                    <div key={star} className="flex items-center gap-2 text-sm">
                      <span className="w-3 text-gray-500">{star}</span>
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-yellow-400 rounded-full transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="w-8 text-gray-400 text-xs">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Reviews List */}
        <div className="p-6 space-y-6">
          {paginatedReviews.length > 0 ? (
            featuredOnly ? (
              <div className="grid md:grid-cols-2 gap-4">
                {paginatedReviews.map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    variant="featured"
                    showProductName={showProductName}
                  />
                ))}
              </div>
            ) : (
              paginatedReviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  showProductName={showProductName}
                />
              ))
            )
          ) : (
            <div className="text-center py-8">
              <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No reviews yet</p>
              <p className="text-sm text-gray-400">
                Be the first to review this product!
              </p>
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-6 border-t border-gray-100">
              {/* Previous Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>

              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => {
                    // Show first page, last page, current page, and pages around current
                    const showPage =
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1;

                    // Show ellipsis for gaps
                    const showEllipsisBefore =
                      page === currentPage - 2 && currentPage > 3;
                    const showEllipsisAfter =
                      page === currentPage + 2 && currentPage < totalPages - 2;

                    if (
                      !showPage &&
                      !showEllipsisBefore &&
                      !showEllipsisAfter
                    ) {
                      return null;
                    }

                    if (showEllipsisBefore || showEllipsisAfter) {
                      return (
                        <span
                          key={`ellipsis-${page}`}
                          className="px-2 text-gray-400"
                        >
                          ...
                        </span>
                      );
                    }

                    return (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => goToPage(page)}
                        className={`w-9 h-9 p-0 ${
                          currentPage === page
                            ? "bg-zh-primary hover:bg-purple-600 text-white"
                            : ""
                        }`}
                      >
                        {page}
                      </Button>
                    );
                  }
                )}
              </div>

              {/* Next Button */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}

          {/* Page Info */}
          {totalPages > 1 && (
            <p className="text-center text-sm text-gray-500">
              Showing {startIndex + 1}-
              {Math.min(endIndex, displayReviews.length)} of{" "}
              {displayReviews.length} reviews
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
