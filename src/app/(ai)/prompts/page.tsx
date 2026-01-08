"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import {
  BookOpen,
  Search,
  Copy,
  Check,
  Star,
  Loader2,
  ChevronDown,
  Wand2,
  ArrowRight,
  Crown,
  Lock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useCreditBalance } from "../CreditContext";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Prompt {
  id: string;
  title: string;
  description: string | null;
  prompt_text: string;
  category: string;
  tags: string[];
  target_ai: string;
  is_premium: boolean;
  is_active: boolean;
  usage_count: number;
  rating_avg: number;
  display_order: number;
}

const CATEGORIES = [
  { id: "all", label: "All Prompts", icon: "📚" },
  { id: "marketing", label: "Marketing", icon: "📣" },
  { id: "sales", label: "Sales", icon: "💰" },
  { id: "copywriting", label: "Copywriting", icon: "✍️" },
  { id: "social_media", label: "Social Media", icon: "📱" },
  { id: "email", label: "Email", icon: "📧" },
  { id: "strategy", label: "Strategy", icon: "🎯" },
  { id: "productivity", label: "Productivity", icon: "⚡" },
];

export default function PromptLibraryPage() {
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const { balance } = useCreditBalance();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userTier, setUserTier] = useState<string>("free");

  const fetchPrompts = useCallback(async () => {
    try {
      const response = await fetch("/api/prompts");
      if (response.ok) {
        const data = await response.json();
        setPrompts(data.prompts || []);
        setUserTier(data.userTier || "free");
      }
    } catch (error) {
      console.error("Error fetching prompts:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoaded) {
      fetchPrompts();
    }
  }, [isLoaded, fetchPrompts]);

  // Filter prompts
  const filteredPrompts = prompts.filter((prompt) => {
    const matchesSearch =
      searchQuery === "" ||
      prompt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prompt.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prompt.tags.some((tag) =>
        tag.toLowerCase().includes(searchQuery.toLowerCase())
      );

    const matchesCategory =
      selectedCategory === "all" || prompt.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleUseInStudio = (promptText: string) => {
    sessionStorage.setItem("prefilledPrompt", promptText);
    router.push("/studio");
  };

  // Get category counts
  const categoryCounts = prompts.reduce(
    (acc, prompt) => {
      acc[prompt.category] = (acc[prompt.category] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  // Show sign-in message for guests
  if (isLoaded && !isSignedIn) {
    return (
      <div className="space-y-8">
        <div className="text-center py-16">
          <div className="w-20 h-20 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Lock className="w-10 h-10 text-gray-400" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Sign In Required
          </h1>
          <p className="text-gray-600 mb-8 max-w-md mx-auto">
            Access our curated library of AI prompts for marketing, sales, and
            business growth. Sign in to view and use prompts.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/login?redirect_url=/prompts">
              <Button className="bg-zh-primary hover:bg-[#A00000] text-white">
                Sign In
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/signup?redirect_url=/prompts">
              <Button variant="outline">Create Account</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <div className="w-12 h-12 bg-linear-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          Prompt Library
        </h1>
        <p className="mt-2 text-gray-600">
          {prompts.length} curated AI prompts for marketing, sales, and business
          growth
        </p>
      </div>

      {/* Subscription Upgrade Banner for free users */}
      {userTier === "free" && (
        <div className="bg-linear-to-r from-amber-50 to-orange-50 rounded-2xl p-4 border border-amber-200">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  Unlock Premium Prompts
                </h3>
                <p className="text-sm text-gray-600">
                  Subscribe to access exclusive premium prompts for advanced
                  strategies
                </p>
              </div>
            </div>
            <Link href="/pricing">
              <Button className="bg-amber-600 hover:bg-amber-700 text-white shrink-0">
                View Plans
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Quick Tips */}
      <div className="bg-linear-to-r from-green-50 to-emerald-50 rounded-2xl p-4 border border-green-100">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center shrink-0">
            <Wand2 className="w-4 h-4 text-green-600" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 mb-1">Pro Tip</h3>
            <p className="text-sm text-gray-600">
              Replace the [PLACEHOLDERS] with your specific details for best
              results. Click &quot;Use in Studio&quot; to automatically load a
              prompt into Content Studio.
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prompts by title, description, or tag..."
              className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
            />
          </div>

          {/* Category Filter */}
          <div className="flex gap-2 overflow-x-auto pb-2 lg:pb-0">
            {CATEGORIES.map((cat) => {
              const count =
                cat.id === "all" ? prompts.length : categoryCounts[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm whitespace-nowrap transition-colors ${
                    selectedCategory === cat.id
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                  <span className="text-xs opacity-70">({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Showing {filteredPrompts.length} of {prompts.length} prompts
        </p>
        {balance?.totalAvailable !== undefined && (
          <p className="text-sm text-gray-500">
            Your balance:{" "}
            <span className="font-semibold text-green-600">
              {balance.totalAvailable} credits
            </span>
          </p>
        )}
      </div>

      {/* Prompts Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-green-600 animate-spin" />
        </div>
      ) : filteredPrompts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-2">
            No prompts found matching your criteria
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("all");
            }}
            className="text-green-600 hover:text-green-700 font-medium"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filteredPrompts.map((prompt) => (
            <motion.div
              key={prompt.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
            >
              {/* Header */}
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-2xl">
                        {CATEGORIES.find((c) => c.id === prompt.category)
                          ?.icon || "📝"}
                      </span>
                      {prompt.is_premium && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full flex items-center gap-1">
                          <Crown className="w-3 h-3" />
                          Premium
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900">{prompt.title}</h3>
                  </div>
                  {prompt.rating_avg > 0 && (
                    <div className="flex items-center gap-1 text-amber-500">
                      <Star className="w-4 h-4 fill-current" />
                      <span className="text-sm font-medium">
                        {prompt.rating_avg}
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {prompt.description}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-2 mb-4">
                  {prompt.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full cursor-pointer hover:bg-gray-200"
                      onClick={() => setSearchQuery(tag)}
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Expand/Collapse */}
                <button
                  onClick={() =>
                    setExpandedId(expandedId === prompt.id ? null : prompt.id)
                  }
                  className="flex items-center gap-2 text-sm text-green-600 hover:text-green-700 font-medium"
                >
                  {expandedId === prompt.id ? "Hide Prompt" : "View Prompt"}
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${expandedId === prompt.id ? "rotate-180" : ""}`}
                  />
                </button>
              </div>

              {/* Expanded Content */}
              <AnimatePresence>
                {expandedId === prompt.id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 pb-5">
                      <div className="bg-gray-50 rounded-xl p-4 mb-4">
                        <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono leading-relaxed">
                          {prompt.prompt_text}
                        </pre>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-500">
                          Used {prompt.usage_count.toLocaleString()} times
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() =>
                              handleCopy(prompt.id, prompt.prompt_text)
                            }
                            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                          >
                            {copiedId === prompt.id ? (
                              <>
                                <Check className="w-4 h-4" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                Copy
                              </>
                            )}
                          </button>
                          <Button
                            onClick={() =>
                              handleUseInStudio(prompt.prompt_text)
                            }
                            className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white rounded-lg"
                          >
                            Use in Studio
                            <ArrowRight className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}

      {/* Bottom CTA */}
      <div className="bg-linear-to-r from-green-500 to-emerald-500 rounded-2xl p-6 text-center text-white">
        <h3 className="text-xl font-bold mb-2">
          Can&apos;t find what you need?
        </h3>
        <p className="text-green-100 mb-4">
          Create custom prompts in Content Studio with your specific
          requirements
        </p>
        <Button
          onClick={() => router.push("/studio")}
          className="bg-white text-green-600 hover:bg-green-50"
        >
          Open Content Studio
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
