"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Sparkles,
  PenTool,
  Brain,
  FileSearch,
  BookOpen,
  Lightbulb,
  ArrowRight,
  Loader2,
  Zap,
  Crown,
  MessageCircle,
  ImageIcon,
  Film,
  Search,
  Music,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";

// Map feature keys to their display metadata
// Keys should match exactly what's stored in ai_feature_config.feature_key
const TOOL_METADATA: Record<
  string,
  {
    href: string;
    icon: React.ElementType;
    gradient: string;
    bgColor: string;
    description: string;
  }
> = {
  // Content Studio variations
  content_studio: {
    href: "/studio",
    icon: PenTool,
    gradient: "from-purple-500 to-pink-500",
    bgColor: "bg-purple-50",
    description:
      "Generate high-converting marketing content with AI. Create social posts, emails, ad copy, and more.",
  },
  content_generate: {
    href: "/studio",
    icon: PenTool,
    gradient: "from-purple-500 to-pink-500",
    bgColor: "bg-purple-50",
    description:
      "Generate high-converting marketing content with AI. Create social posts, emails, ad copy, and more.",
  },
  // Business Brain variations
  business_brain: {
    href: "/brain",
    icon: Brain,
    gradient: "from-blue-500 to-cyan-500",
    bgColor: "bg-blue-50",
    description:
      "Your AI-powered business advisor. Get instant answers to strategy, marketing, and operations questions.",
  },
  chat: {
    href: "/brain",
    icon: Brain,
    gradient: "from-blue-500 to-cyan-500",
    bgColor: "bg-blue-50",
    description:
      "Your AI-powered business advisor. Get instant answers to strategy, marketing, and operations questions.",
  },
  // Document Review variations
  document_review: {
    href: "/review",
    icon: FileSearch,
    gradient: "from-green-500 to-emerald-500",
    bgColor: "bg-green-50",
    description:
      "AI-powered contract and pitch deck analysis. Get detailed feedback and improvement suggestions.",
  },
  review_analyze: {
    href: "/review",
    icon: FileSearch,
    gradient: "from-green-500 to-emerald-500",
    bgColor: "bg-green-50",
    description:
      "AI-powered contract and pitch deck analysis. Get detailed feedback and improvement suggestions.",
  },
  // Prompt Library variations
  prompt_library: {
    href: "/prompts",
    icon: BookOpen,
    gradient: "from-orange-500 to-amber-500",
    bgColor: "bg-orange-50",
    description:
      "Curated library of proven AI prompts for entrepreneurs. Copy, customize, and use instantly.",
  },
  prompts: {
    href: "/prompts",
    icon: BookOpen,
    gradient: "from-orange-500 to-amber-500",
    bgColor: "bg-orange-50",
    description:
      "Curated library of proven AI prompts for entrepreneurs. Copy, customize, and use instantly.",
  },
  // Idea Auditor variations
  idea_auditor: {
    href: "/idea-auditor",
    icon: Lightbulb,
    gradient: "from-yellow-500 to-orange-500",
    bgColor: "bg-yellow-50",
    description:
      "Validate your startup ideas with AI analysis. Get market insights, risk assessment, and recommendations.",
  },
  idea_audit: {
    href: "/idea-auditor",
    icon: Lightbulb,
    gradient: "from-yellow-500 to-orange-500",
    bgColor: "bg-yellow-50",
    description:
      "Validate your startup ideas with AI analysis. Get market insights, risk assessment, and recommendations.",
  },
  // New AI Modules
  virtual_studio: {
    href: "/virtual-studio",
    icon: ImageIcon,
    gradient: "from-purple-500 to-pink-500",
    bgColor: "bg-purple-50",
    description:
      "AI-powered image generation for product photography and brand assets.",
  },
  cinematic_creator: {
    href: "/cinematic-creator",
    icon: Film,
    gradient: "from-blue-500 to-purple-500",
    bgColor: "bg-blue-50",
    description:
      "Generate professional videos from text or images for commercials and content.",
  },
  growth_engine: {
    href: "/growth-engine",
    icon: Search,
    gradient: "from-emerald-500 to-teal-500",
    bgColor: "bg-emerald-50",
    description:
      "Real-time SEO audit with AI recommendations and keyword opportunities.",
  },
  audio_lab: {
    href: "/audio-lab",
    icon: Music,
    gradient: "from-pink-500 to-orange-500",
    bgColor: "bg-pink-50",
    description:
      "Generate custom music and audio for videos, podcasts, and content.",
  },
  // Support Chat
  support_chat: {
    href: "/support",
    icon: MessageCircle,
    gradient: "from-teal-500 to-cyan-500",
    bgColor: "bg-teal-50",
    description:
      "AI-powered customer support. Get instant help with your questions anytime.",
  },
};

// Default metadata for tools not in the mapping
const DEFAULT_METADATA = {
  href: "/ai-studio",
  icon: Sparkles,
  gradient: "from-gray-500 to-gray-600",
  bgColor: "bg-gray-50",
  description: "AI-powered tool for entrepreneurs.",
};

// Fallback tools in case database is empty
const FALLBACK_TOOLS = [
  {
    feature_key: "content_generate",
    name: "AI Content Studio",
    credits_per_use: 5,
    min_tier: "starter",
  },
  {
    feature_key: "chat",
    name: "Business Brain AI",
    credits_per_use: 1,
    min_tier: "starter",
  },
  {
    feature_key: "review_analyze",
    name: "Contract & Pitch Review",
    credits_per_use: 5,
    min_tier: "starter",
  },
  {
    feature_key: "prompts",
    name: "Prompt Library",
    credits_per_use: 1,
    min_tier: "starter",
  },
  {
    feature_key: "idea_audit",
    name: "Startup Idea Auditor",
    credits_per_use: 10,
    min_tier: "starter",
  },
];

interface AIFeature {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  credits_per_use: number;
  min_tier: string;
  is_active: boolean;
}

export default function AIToolsPage() {
  const [tools, setTools] = useState<AIFeature[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTools = async () => {
      try {
        const res = await fetch("/api/ai/features");
        if (res.ok) {
          const data = await res.json();
          if (data.features && data.features.length > 0) {
            // Filter out support_chat as it's available for everyone
            const filteredTools = data.features.filter(
              (f: AIFeature) => f.feature_key !== "support_chat"
            );
            setTools(filteredTools);
          } else {
            setTools(FALLBACK_TOOLS as AIFeature[]);
          }
        } else {
          setTools(FALLBACK_TOOLS as AIFeature[]);
        }
      } catch (error) {
        console.error("Error fetching AI tools:", error);
        setTools(FALLBACK_TOOLS as AIFeature[]);
      } finally {
        setLoading(false);
      }
    };
    fetchTools();
  }, []);

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case "free":
        return { label: "Free", className: "bg-gray-100 text-gray-600" };
      case "starter":
        return {
          label: "Starter+",
          className: "bg-purple-100 text-purple-700",
        };
      case "pro":
        return { label: "Pro+", className: "bg-blue-100 text-blue-700" };
      case "elite":
        return { label: "Elite", className: "bg-amber-100 text-amber-700" };
      default:
        return { label: "All Plans", className: "bg-gray-100 text-gray-600" };
    }
  };

  return (
    <>
      <Header />
      <main className="min-h-screen bg-linear-to-br from-purple-50 via-white to-white pt-24 pb-16">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-full text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              AI-Powered Business Tools
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
              Supercharge Your Business
              <br />
              <span className="bg-linear-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
                with AI Tools
              </span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Access our suite of AI-powered tools designed to help
              entrepreneurs save time, make better decisions, and scale faster.
            </p>
          </motion.div>

          {/* Tools Grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {tools.map((tool, index) => {
                const metadata =
                  TOOL_METADATA[tool.feature_key] || DEFAULT_METADATA;
                const Icon = metadata.icon;
                const tierBadge = getTierBadge(tool.min_tier);

                return (
                  <motion.div
                    key={tool.feature_key}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                  >
                    <Link href={metadata.href}>
                      <div
                        className={`group relative p-6 rounded-2xl border border-gray-200 bg-white hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden h-full`}
                      >
                        {/* Background gradient on hover */}
                        <div
                          className={`absolute inset-0 bg-linear-to-br ${metadata.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}
                        />

                        {/* Icon */}
                        <div
                          className={`w-14 h-14 rounded-xl bg-linear-to-br ${metadata.gradient} flex items-center justify-center mb-4`}
                        >
                          <Icon className="w-7 h-7 text-white" />
                        </div>

                        {/* Content */}
                        <div className="relative">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-bold text-gray-900 group-hover:text-purple-600 transition-colors">
                              {tool.name}
                            </h3>
                          </div>

                          <p className="text-gray-600 mb-4 line-clamp-2">
                            {tool.description || metadata.description}
                          </p>

                          {/* Badges */}
                          <div className="flex items-center gap-2 mb-4">
                            <span
                              className={`text-xs font-medium px-2.5 py-1 rounded-full ${tierBadge.className}`}
                            >
                              {tierBadge.label}
                            </span>
                            {tool.credits_per_use > 0 && (
                              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 flex items-center gap-1">
                                <Zap className="w-3 h-3" />
                                {tool.credits_per_use} credits
                              </span>
                            )}
                            {tool.credits_per_use === 0 && (
                              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-green-100 text-green-700">
                                Free to use
                              </span>
                            )}
                          </div>

                          {/* CTA */}
                          <div className="flex items-center text-purple-600 font-medium group-hover:gap-2 transition-all">
                            <span>Try Now</span>
                            <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* CTA Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="mt-16 text-center"
          >
            <div className="bg-linear-to-r from-purple-600 to-pink-500 rounded-3xl p-8 md:p-12">
              <div className="flex items-center justify-center gap-2 mb-4">
                <Crown className="w-6 h-6 text-yellow-300" />
                <span className="text-white/90 font-medium">
                  Unlock All AI Tools
                </span>
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-4">
                Get Unlimited Access to Every Tool
              </h2>
              <p className="text-white/80 max-w-2xl mx-auto mb-8">
                Subscribe to get monthly credits, priority support, and
                exclusive access to premium features and new tools as they
                launch.
              </p>
              <Link href="/pricing">
                <Button
                  size="lg"
                  className="bg-white text-purple-600 hover:bg-gray-100 font-bold px-8"
                >
                  View Pricing Plans
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </div>
          </motion.div>
        </section>
      </main>
      <Footer />
    </>
  );
}
