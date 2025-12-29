"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { StarRating } from "@/components/reviews/StarRating";
import {
  Check,
  X,
  MessageSquare,
  ArrowLeft,
  Loader2,
  Filter,
  CheckSquare,
  Square,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  user_id: string;
  user_name: string;
  rating: number;
  title: string;
  content: string;
  is_verified_purchase: boolean;
  is_approved: boolean;
  is_featured: boolean;
  created_at: string;
  admin_response?: string;
}

export default function ReviewModerationPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReviews, setSelectedReviews] = useState<Set<string>>(
    new Set()
  );
  const [filter, setFilter] = useState<"pending" | "approved" | "all">(
    "pending"
  );
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [respondingTo, setRespondingTo] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [submittingResponse, setSubmittingResponse] = useState(false);

  useEffect(() => {
    fetchReviews();
  }, [filter]);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/reviews?filter=${filter}`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
      }
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
      toast.error("Failed to load reviews");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (reviewId: string) => {
    setProcessingIds((prev) => new Set(prev).add(reviewId));
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_approved: true }),
      });

      if (res.ok) {
        toast.success("Review approved");
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, is_approved: true } : r))
        );
        if (filter === "pending") {
          setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        }
      }
    } catch (_error) {
      toast.error("Failed to approve review!");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(reviewId);
        return next;
      });
    }
  };

  const handleReject = async (reviewId: string) => {
    setProcessingIds((prev) => new Set(prev).add(reviewId));
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Review rejected and deleted");
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      }
    } catch (_error) {
      toast.error("Failed to reject review!");
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev);
        next.delete(reviewId);
        return next;
      });
    }
  };

  const handleBulkApprove = async () => {
    const ids = Array.from(selectedReviews);
    for (const id of ids) {
      await handleApprove(id);
    }
    setSelectedReviews(new Set());
  };

  const handleBulkReject = async () => {
    const ids = Array.from(selectedReviews);
    for (const id of ids) {
      await handleReject(id);
    }
    setSelectedReviews(new Set());
  };

  const handleSubmitResponse = async (reviewId: string) => {
    if (!responseText.trim()) return;

    setSubmittingResponse(true);
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: responseText }),
      });

      if (res.ok) {
        toast.success("Response added");
        setReviews((prev) =>
          prev.map((r) =>
            r.id === reviewId ? { ...r, admin_response: responseText } : r
          )
        );
        setRespondingTo(null);
        setResponseText("");
      }
    } catch (_error) {
      toast.error("Failed to add response!");
    } finally {
      setSubmittingResponse(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedReviews((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedReviews.size === reviews.length) {
      setSelectedReviews(new Set());
    } else {
      setSelectedReviews(new Set(reviews.map((r) => r.id)));
    }
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const pendingCount = reviews.filter((r) => !r.is_approved).length;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/reviews"
              className="p-2 hover:bg-white rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </Link>
            <div>
              <h1 className="font-heading text-2xl font-bold text-[#070707]">
                Review Moderation
              </h1>
              <p className="text-gray-600">
                Approve or reject customer reviews
              </p>
            </div>
          </div>

          {pendingCount > 0 && (
            <Badge className="bg-amber-100 text-amber-700 border-amber-200">
              <Clock className="w-3 h-3 mr-1" />
              {pendingCount} Pending
            </Badge>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-600 mr-4">Filter:</span>
            {(["pending", "approved", "all"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  filter === f
                    ? "bg-[#CB0000] text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>

          {selectedReviews.size > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">
                {selectedReviews.size} selected
              </span>
              <Button
                size="sm"
                onClick={handleBulkApprove}
                className="bg-green-600 hover:bg-green-700"
              >
                <Check className="w-4 h-4 mr-1" />
                Approve All
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleBulkReject}
              >
                <X className="w-4 h-4 mr-1" />
                Reject All
              </Button>
            </div>
          )}
        </div>

        {/* Reviews List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
          </div>
        ) : reviews.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center">
            <Check className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-[#070707] mb-2">
              All Caught Up!
            </h2>
            <p className="text-gray-600">
              {filter === "pending"
                ? "No reviews pending moderation"
                : "No reviews to display"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Select All Header */}
            <div className="bg-white rounded-xl px-4 py-3 flex items-center gap-4">
              <button
                onClick={toggleSelectAll}
                className="text-gray-500 hover:text-[#CB0000]"
              >
                {selectedReviews.size === reviews.length ? (
                  <CheckSquare className="w-5 h-5" />
                ) : (
                  <Square className="w-5 h-5" />
                )}
              </button>
              <span className="text-sm text-gray-600">
                {reviews.length} review{reviews.length !== 1 ? "s" : ""}
              </span>
            </div>

            {/* Review Cards */}
            {reviews.map((review) => (
              <div
                key={review.id}
                className={`bg-white rounded-xl p-6 border-l-4 ${
                  review.is_approved ? "border-green-500" : "border-amber-400"
                }`}
              >
                <div className="flex items-start gap-4">
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleSelect(review.id)}
                    className="mt-1 text-gray-500 hover:text-[#CB0000]"
                  >
                    {selectedReviews.has(review.id) ? (
                      <CheckSquare className="w-5 h-5 text-[#CB0000]" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-[#070707]">
                            {review.user_name}
                          </span>
                          {review.is_verified_purchase && (
                            <Badge
                              variant="outline"
                              className="text-green-600 border-green-200"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Verified
                            </Badge>
                          )}
                          {!review.is_approved && (
                            <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                              <AlertTriangle className="w-3 h-3 mr-1" />
                              Pending
                            </Badge>
                          )}
                        </div>
                        <StarRating rating={review.rating} size="sm" />
                      </div>
                      <span className="text-xs text-gray-400">
                        {formatDate(review.created_at)}
                      </span>
                    </div>

                    {review.product_name && (
                      <p className="text-sm text-gray-500 mb-2">
                        Product: <strong>{review.product_name}</strong>
                      </p>
                    )}

                    <h4 className="font-medium text-[#070707] mb-1">
                      {review.title}
                    </h4>
                    <p className="text-gray-600 text-sm mb-4">
                      {review.content}
                    </p>

                    {/* Admin Response */}
                    {review.admin_response && (
                      <div className="bg-gray-50 rounded-lg p-4 mb-4 border-l-4 border-[#CB0000]">
                        <p className="text-xs text-gray-500 mb-1">
                          Admin Response:
                        </p>
                        <p className="text-sm text-gray-700">
                          {review.admin_response}
                        </p>
                      </div>
                    )}

                    {/* Response Form */}
                    {respondingTo === review.id && (
                      <div className="bg-gray-50 rounded-lg p-4 mb-4">
                        <Textarea
                          value={responseText}
                          onChange={(e) => setResponseText(e.target.value)}
                          placeholder="Write your response..."
                          rows={3}
                          className="mb-3"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSubmitResponse(review.id)}
                            disabled={
                              submittingResponse || !responseText.trim()
                            }
                          >
                            {submittingResponse ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-1" />
                            ) : (
                              <Check className="w-4 h-4 mr-1" />
                            )}
                            Submit Response
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRespondingTo(null);
                              setResponseText("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      {!review.is_approved && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleApprove(review.id)}
                            disabled={processingIds.has(review.id)}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            {processingIds.has(review.id) ? (
                              <Loader2 className="w-4 h-4 animate-spin mr-1" />
                            ) : (
                              <Check className="w-4 h-4 mr-1" />
                            )}
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleReject(review.id)}
                            disabled={processingIds.has(review.id)}
                          >
                            <X className="w-4 h-4 mr-1" />
                            Reject
                          </Button>
                        </>
                      )}
                      {!review.admin_response && respondingTo !== review.id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setRespondingTo(review.id)}
                        >
                          <MessageSquare className="w-4 h-4 mr-1" />
                          Respond
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
