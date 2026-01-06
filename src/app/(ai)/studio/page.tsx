"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  PenTool,
  Loader2,
  Copy,
  Check,
  Bookmark,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCreditBalance } from "../CreditContext";
import { UpgradePrompt } from "@/components/credits";

// Fallback content types if database is not available
const FALLBACK_CONTENT_TYPES = [
  {
    key: "social_post",
    label: "Social Media Post",
    icon: "📱",
    placeholder: "What would you like to post about?",
  },
  {
    key: "email_subject",
    label: "Email Subject Line",
    icon: "📧",
    placeholder: "What is the email about?",
  },
  {
    key: "email_body",
    label: "Email Body",
    icon: "✉️",
    placeholder: "What message do you want to convey?",
  },
  {
    key: "product_description",
    label: "Product Description",
    icon: "🛍️",
    placeholder: "Describe your product...",
  },
  {
    key: "blog_intro",
    label: "Blog Introduction",
    icon: "📝",
    placeholder: "What is your blog post about?",
  },
  {
    key: "ad_copy",
    label: "Ad Copy",
    icon: "📢",
    placeholder: "What are you advertising?",
  },
  {
    key: "tagline",
    label: "Tagline/Slogan",
    icon: "💬",
    placeholder: "Describe your brand or product...",
  },
  {
    key: "cta",
    label: "Call to Action",
    icon: "🎯",
    placeholder: "What action do you want users to take?",
  },
  {
    key: "custom",
    label: "Custom Prompt",
    icon: "✨",
    placeholder: "Enter your custom prompt...",
  },
];

// Tone options
const TONES = [
  "Professional",
  "Casual",
  "Friendly",
  "Urgent",
  "Persuasive",
  "Informative",
  "Witty",
  "Inspirational",
];

interface ContentType {
  key: string;
  label: string;
  icon: string;
  placeholder?: string | null;
  system_prompt?: string | null;
}

interface Generation {
  id: string;
  content: string;
  contentType: string;
  timestamp: Date;
}

export default function ContentStudioPage() {
  const router = useRouter();
  const { balance, refreshBalance } = useCreditBalance();
  const [contentTypes, setContentTypes] = useState<ContentType[]>(
    FALLBACK_CONTENT_TYPES
  );
  const [topic, setTopic] = useState("");
  const [contentType, setContentType] = useState("social_post");
  const [tone, setTone] = useState("Professional");
  const [additionalContext, setAdditionalContext] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);

  // Fetch content types from database
  useEffect(() => {
    const fetchContentTypes = async () => {
      try {
        const res = await fetch("/api/content-types");
        if (res.ok) {
          const data = await res.json();
          if (data.contentTypes && data.contentTypes.length > 0) {
            setContentTypes(data.contentTypes);
          }
        }
      } catch (error) {
        console.error("Error fetching content types:", error);
        // Keep using fallback types
      }
    };
    fetchContentTypes();
  }, []);

  // Check for prefilled prompt from Prompt Library
  useEffect(() => {
    const prefilledPrompt = sessionStorage.getItem("prefilledPrompt");
    if (prefilledPrompt) {
      setTopic(prefilledPrompt);
      setContentType("custom");
      sessionStorage.removeItem("prefilledPrompt");
    }
  }, []);

  const selectedType = contentTypes.find((t) => t.key === contentType);

  const handleGenerate = async () => {
    if (!topic.trim() || isGenerating) return;

    setIsGenerating(true);

    try {
      const response = await fetch("/api/ai/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          contentType,
          tone,
          additionalContext,
        }),
      });

      const data = await response.json();

      // Handle access control errors with toast + upgrade prompt
      if (response.status === 403) {
        if (data.code === "INSUFFICIENT_CREDITS") {
          toast.error("Insufficient Credits", {
            description: "You don't have enough credits for this action.",
            action: {
              label: "Get Credits",
              onClick: () => router.push("/pricing"),
            },
          });
        } else if (data.needsUpgrade) {
          toast.error("Upgrade Required", {
            description: data.error || "This feature requires a higher tier.",
            action: {
              label: "Upgrade Plan",
              onClick: () => router.push("/pricing"),
            },
          });
        }
        return;
      }

      if (!response.ok) {
        toast.error("Generation Failed", {
          description: data.error || "Something went wrong. Please try again.",
        });
        return;
      }

      if (data.content) {
        const newGeneration: Generation = {
          id: Date.now().toString(),
          content: data.content,
          contentType,
          timestamp: new Date(),
        };
        setGenerations([newGeneration, ...generations]);
        await refreshBalance();
      }
    } catch (error) {
      console.error("Error generating content:", error);
      toast.error("Network Error", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (id: string, content: string) => {
    await navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const canGenerate = balance?.totalAvailable && balance.totalAvailable > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <div className="w-12 h-12 bg-linear-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
              <PenTool className="w-6 h-6 text-white" />
            </div>
            Content Studio
          </h1>
          <p className="mt-2 text-gray-600">
            Generate high-converting marketing content with AI
          </p>
        </div>
      </div>

      {/* Upgrade prompt if needed */}
      {balance && balance.totalAvailable <= 5 && (
        <UpgradePrompt
          currentTier={balance.currentTier}
          creditsRemaining={balance.totalAvailable}
          variant="banner"
          feature="Content Studio"
        />
      )}

      {/* Main Content */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Input Panel */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-bold text-gray-900 mb-6">Create Content</h2>

          {/* Content Type */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Content Type
            </label>
            <div className="relative">
              <button
                onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                className="w-full flex items-center justify-between px-4 py-3 border border-gray-200 rounded-xl hover:border-gray-300 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl">{selectedType?.icon}</span>
                  <span className="text-gray-900">{selectedType?.label}</span>
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-gray-400 transition-transform ${
                    showTypeDropdown ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {showTypeDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-10 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg overflow-hidden"
                  >
                    {contentTypes.map((type) => (
                      <button
                        key={type.key}
                        onClick={() => {
                          setContentType(type.key);
                          setShowTypeDropdown(false);
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors ${
                          type.key === contentType
                            ? "bg-purple-50 text-purple-700"
                            : ""
                        }`}
                      >
                        <span className="text-xl">{type.icon}</span>
                        <span>{type.label}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Topic */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What's it about?
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Describe your topic, product, or message..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 resize-none"
              rows={4}
            />
          </div>

          {/* Tone */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tone
            </label>
            <div className="flex flex-wrap gap-2">
              {TONES.map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    tone === t
                      ? "bg-purple-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Context */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Additional context (optional)
            </label>
            <input
              type="text"
              value={additionalContext}
              onChange={(e) => setAdditionalContext(e.target.value)}
              placeholder="Target audience, key points, etc."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
            />
          </div>

          {/* Generate Button */}
          <Button
            onClick={handleGenerate}
            disabled={!topic.trim() || isGenerating || !canGenerate}
            className="w-full bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl py-3"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 mr-2" />
                Generate Content
                <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs">
                  1 credit
                </span>
              </>
            )}
          </Button>
        </div>

        {/* Output Panel */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h2 className="font-bold text-gray-900 mb-6">Generated Content</h2>

          {generations.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <PenTool className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500">
                Your generated content will appear here
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {generations.map((gen) => (
                <motion.div
                  key={gen.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-gray-50 rounded-xl"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-500 flex items-center gap-2">
                      <span>
                        {contentTypes.find((t) => t.key === gen.contentType)
                          ?.icon || "📝"}
                      </span>
                      {contentTypes.find((t) => t.key === gen.contentType)
                        ?.label || "Content"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleCopy(gen.id, gen.content)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                      >
                        {copiedId === gen.id ? (
                          <Check className="w-4 h-4 text-green-500" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <button className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded-lg transition-colors">
                        <Bookmark className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-gray-900 whitespace-pre-wrap">
                    {gen.content}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
