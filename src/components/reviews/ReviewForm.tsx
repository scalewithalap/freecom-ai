"use client";

import { useState } from "react";
import { X, Loader2, Gift, Copy, Check, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StarRating } from "./StarRating";
import { motion, AnimatePresence } from "motion/react";

interface ReviewFormProps {
  productId: string;
  productName: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ReviewReward {
  code: string;
  discountPercent: number;
  expiresAt: string;
  message: string;
}

export function ReviewForm({
  productId,
  productName,
  onClose,
  onSuccess,
}: ReviewFormProps) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [reward, setReward] = useState<ReviewReward | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          title,
          content,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit review");
      }

      // Check if we got a reward
      if (data.reward) {
        setReward(data.reward);
      } else {
        onSuccess();
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    if (reward?.code) {
      await navigator.clipboard.writeText(reward.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCloseWithReward = () => {
    onSuccess();
    onClose();
  };

  const formatExpiryDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <AnimatePresence mode="wait">
          {reward ? (
            // ================================================================
            // REWARD SUCCESS SCREEN
            // ================================================================
            <motion.div
              key="reward"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="p-8 text-center"
            >
              {/* Celebration Icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.1 }}
                className="w-20 h-20 rounded-full bg-linear-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/30"
              >
                <PartyPopper className="w-10 h-10 text-white" />
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="font-heading text-2xl font-bold text-zh-headline mb-2"
              >
                Thank You!
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-gray-600 mb-6"
              >
                Your review has been submitted successfully!
              </motion.p>

              {/* Reward Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-linear-to-br from-purple-600/5 to-(--zh-primary)/5 border-2 border-dashed border-purple-600/30 rounded-xl p-6 mb-6"
              >
                <div className="flex items-center justify-center gap-2 text-purple-600 mb-3">
                  <Gift className="w-5 h-5" />
                  <span className="font-bold text-sm uppercase tracking-wide">
                    Your Reward
                  </span>
                </div>

                <p className="text-3xl font-heading font-bold text-zh-headline mb-1">
                  {reward.discountPercent}% OFF
                </p>
                <p className="text-sm text-gray-500 mb-4">Your next purchase</p>

                {/* Discount Code */}
                <div className="flex items-center justify-center gap-2 bg-white rounded-lg p-3 border border-gray-200">
                  <code className="font-mono text-lg font-bold text-zh-headline tracking-wider">
                    {reward.code}
                  </code>
                  <button
                    onClick={copyCode}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    title="Copy code"
                  >
                    {copied ? (
                      <Check className="w-5 h-5 text-green-500" />
                    ) : (
                      <Copy className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                </div>

                <p className="text-xs text-gray-400 mt-3">
                  Valid until {formatExpiryDate(reward.expiresAt)}
                </p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                <Button
                  onClick={handleCloseWithReward}
                  className="w-full bg-zh-primary hover:bg-purple-600 text-white font-bold py-6 rounded-xl"
                >
                  Continue Shopping
                </Button>
              </motion.div>
            </motion.div>
          ) : (
            // ================================================================
            // REVIEW FORM
            // ================================================================
            <motion.div
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-zh-headline">
                      Write a Review
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">{productName}</p>
                  </div>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Reward Teaser */}
              <div className="mx-6 mt-4 p-4 bg-linear-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-500 flex items-center justify-center shrink-0">
                    <Gift className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-green-800 text-sm">
                      Get 10% off your next purchase!
                    </p>
                    <p className="text-xs text-green-600">
                      Complete your review to receive a discount code.
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Your Rating</Label>
                  <div className="flex items-center gap-3">
                    <StarRating
                      rating={rating}
                      size="lg"
                      interactive
                      onRatingChange={setRating}
                    />
                    <span className="text-sm text-gray-500">
                      {rating === 5 && "Excellent!"}
                      {rating === 4 && "Great!"}
                      {rating === 3 && "Good"}
                      {rating === 2 && "Fair"}
                      {rating === 1 && "Poor"}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-medium">
                    Review Title
                  </Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Summarize your experience"
                    maxLength={200}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="content" className="text-sm font-medium">
                    Your Review
                  </Label>
                  <Textarea
                    id="content"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Share your experience with this product..."
                    rows={4}
                    required
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="flex-1"
                    disabled={loading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-zh-primary hover:bg-purple-600"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Review"
                    )}
                  </Button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
