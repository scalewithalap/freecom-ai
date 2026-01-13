"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import { StarRating } from "./StarRating";
import {
  Check,
  Award,
  Package,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
} from "lucide-react";
import { siteConfig } from "@/lib/site-config";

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
  helpful_count?: number;
  not_helpful_count?: number;
  admin_response?: string | null;
  admin_response_date?: string | null;
}

interface ReviewCardProps {
  review: Review;
  variant?: "default" | "featured";
  showProductName?: boolean;
  showVoting?: boolean;
}

export function ReviewCard({
  review,
  variant = "default",
  showProductName = false,
  showVoting = true,
}: ReviewCardProps) {
  const { user } = useUser();
  const [userVote, setUserVote] = useState<"helpful" | "not_helpful" | null>(
    null
  );
  const [helpfulCount, setHelpfulCount] = useState(review.helpful_count || 0);
  const [notHelpfulCount, setNotHelpfulCount] = useState(
    review.not_helpful_count || 0
  );
  const [voting, setVoting] = useState(false);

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

  // Fetch user's existing vote
  useEffect(() => {
    if (user && showVoting) {
      fetch(`/api/reviews/${review.id}/vote`)
        .then((res) => res.json())
        .then((data) => {
          if (data.voteType) setUserVote(data.voteType);
        })
        .catch(console.error);
    }
  }, [user, review.id, showVoting]);

  const handleVote = async (voteType: "helpful" | "not_helpful") => {
    if (!user || voting) return;

    setVoting(true);
    try {
      const res = await fetch(`/api/reviews/${review.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voteType }),
      });

      if (res.ok) {
        const data = await res.json();

        if (data.action === "added") {
          setUserVote(voteType);
          if (voteType === "helpful") setHelpfulCount((c) => c + 1);
          else setNotHelpfulCount((c) => c + 1);
        } else if (data.action === "removed") {
          if (userVote === "helpful")
            setHelpfulCount((c) => Math.max(0, c - 1));
          else setNotHelpfulCount((c) => Math.max(0, c - 1));
          setUserVote(null);
        } else if (data.action === "changed") {
          if (voteType === "helpful") {
            setHelpfulCount((c) => c + 1);
            setNotHelpfulCount((c) => Math.max(0, c - 1));
          } else {
            setNotHelpfulCount((c) => c + 1);
            setHelpfulCount((c) => Math.max(0, c - 1));
          }
          setUserVote(voteType);
        }
      }
    } catch (error) {
      console.error("Failed to vote:", error);
    } finally {
      setVoting(false);
    }
  };

  // Voting UI component
  const VotingSection = () => (
    <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100">
      <span className="text-xs text-gray-500">Was this helpful?</span>
      <div className="flex items-center gap-3">
        <button
          onClick={() => handleVote("helpful")}
          disabled={voting || !user}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-colors ${
            userVote === "helpful"
              ? "bg-green-100 text-green-700"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          } ${!user ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          <span>Yes{helpfulCount > 0 ? ` (${helpfulCount})` : ""}</span>
        </button>
        <button
          onClick={() => handleVote("not_helpful")}
          disabled={voting || !user}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition-colors ${
            userVote === "not_helpful"
              ? "bg-red-100 text-red-700"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          } ${!user ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          <ThumbsDown className="w-3.5 h-3.5" />
          <span>No{notHelpfulCount > 0 ? ` (${notHelpfulCount})` : ""}</span>
        </button>
      </div>
    </div>
  );

  // Admin response component
  const AdminResponse = () =>
    review.admin_response ? (
      <div className="mt-4 ml-8 p-4 bg-gray-50 rounded-lg border-l-4 border-us-primary">
        <div className="flex items-center gap-2 mb-2">
          <MessageSquare className="w-4 h-4 text-us-primary" />
          <span className="font-semibold text-sm text-us-headline">
            {siteConfig.branding.reviewResponseFrom}
          </span>
          {review.admin_response_date && (
            <span className="text-xs text-gray-400">
              {new Date(review.admin_response_date).toLocaleDateString()}
            </span>
          )}
        </div>
        <p className="text-sm text-gray-600">{review.admin_response}</p>
      </div>
    ) : null;

  if (variant === "featured") {
    return (
      <div className="bg-linear-to-br from-white to-purple-50/30 rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start gap-4">
          <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 bg-linear-to-br from-us-primary to-purple-600">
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
              <span className="font-semibold text-us-headline">
                {review.user_name}
              </span>
              {review.is_verified_purchase && (
                <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  <Check className="w-3 h-3" />
                  Verified
                </span>
              )}
              {review.is_featured && (
                <span className="inline-flex items-center gap-1 text-xs text-purple-600 bg-purple-600/10 px-2 py-0.5 rounded-full">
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
            <span className="font-medium text-us-headline">
              {review.product_name}
            </span>
          </div>
        )}
        <h4 className="font-semibold text-us-headline mt-4 mb-2">
          {review.title}
        </h4>
        <p className="text-gray-600 text-sm leading-relaxed">
          {review.content}
        </p>
        <p className="text-xs text-gray-400 mt-4">{date}</p>
        <AdminResponse />
        {showVoting && <VotingSection />}
      </div>
    );
  }

  return (
    <div className="border-b border-gray-100 pb-6 last:border-0">
      <div className="flex items-start gap-4">
        <div className="relative w-10 h-10 rounded-full overflow-hidden shrink-0 bg-linear-to-br from-us-primary to-purple-600">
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
              <span className="font-semibold text-us-headline">
                {review.user_name}
              </span>
              {review.is_verified_purchase && (
                <span className="inline-flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                  <Check className="w-3 h-3" />
                  Verified
                </span>
              )}
              {review.is_featured && (
                <span className="inline-flex items-center gap-1 text-xs text-purple-600 bg-purple-600/10 px-2 py-0.5 rounded-full">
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
              <span className="font-medium text-us-headline">
                {review.product_name}
              </span>
            </div>
          )}
          <h4 className="font-medium text-us-headline mt-3 mb-1">
            {review.title}
          </h4>
          <p className="text-gray-600 text-sm leading-relaxed">
            {review.content}
          </p>
          <AdminResponse />
          {showVoting && <VotingSection />}
        </div>
      </div>
    </div>
  );
}
