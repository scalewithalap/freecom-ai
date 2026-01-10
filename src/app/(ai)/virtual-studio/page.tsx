"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  ImageIcon,
  Sparkles,
  Download,
  Loader2,
  RefreshCw,
  Copy,
  Check,
  Wand2,
  Grid3X3,
  Layers,
  Crown,
  ArrowRight,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreditBalance } from "../CreditContext";
import { FEATURE_INFO } from "@/lib/credits/constants";
import { toast } from "sonner";
import Image from "next/image";

// Style presets with visual metadata
const STYLE_PRESETS = [
  {
    id: "photorealistic",
    name: "Photorealistic",
    emoji: "📸",
    description: "Ultra-realistic product photography",
  },
  {
    id: "minimalist",
    name: "Minimalist",
    emoji: "◻️",
    description: "Clean, modern design",
  },
  {
    id: "commercial",
    name: "Commercial",
    emoji: "🎯",
    description: "Ad-ready product shots",
  },
  {
    id: "lifestyle",
    name: "Lifestyle",
    emoji: "🌿",
    description: "Natural, aspirational settings",
  },
  {
    id: "vintage",
    name: "Vintage",
    emoji: "📻",
    description: "Retro, nostalgic aesthetic",
  },
  {
    id: "neon",
    name: "Neon",
    emoji: "💜",
    description: "Vibrant, futuristic glow",
  },
  {
    id: "watercolor",
    name: "Watercolor",
    emoji: "🎨",
    description: "Artistic, soft painted style",
  },
  {
    id: "3d_render",
    name: "3D Render",
    emoji: "🧊",
    description: "CGI quality materials",
  },
];

// Aspect ratio options
const ASPECT_RATIOS = [
  { id: "1:1", name: "Square", icon: "⬜", dimensions: "1024×1024" },
  { id: "4:3", name: "Landscape", icon: "🖼️", dimensions: "1024×768" },
  { id: "3:4", name: "Portrait", icon: "📱", dimensions: "768×1024" },
  { id: "16:9", name: "Widescreen", icon: "📺", dimensions: "1024×576" },
  { id: "9:16", name: "Story", icon: "📲", dimensions: "576×1024" },
];

interface Generation {
  id: string;
  prompt: string;
  style_preset: string;
  aspect_ratio: string;
  image_url: string;
  created_at: string;
  is_favorite: boolean;
}

export default function VirtualStudioPage() {
  const { balance, refreshBalance } = useCreditBalance();
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [stylePreset, setStylePreset] = useState("photorealistic");
  const [aspectRatio, setAspectRatio] = useState("1:1");
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

  const featureInfo = FEATURE_INFO.virtual_studio;
  const hasCredits =
    (balance?.totalAvailable || 0) >= featureInfo.creditsPerUse;

  // Fetch generation history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("/api/ai/image/generate?limit=20");
        if (res.ok) {
          const data = await res.json();
          setGenerations(data.generations || []);
        }
      } catch (error) {
        console.error("Error fetching history:", error);
      }
    };
    fetchHistory();
  }, [currentImage]);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    if (!hasCredits) {
      setUpgradeReason("You need more credits to generate images.");
      setShowUpgrade(true);
      return;
    }

    setIsGenerating(true);

    try {
      const res = await fetch("/api/ai/image/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          stylePreset,
          aspectRatio,
          negativePrompt,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setUpgradeReason(data.error || "Upgrade required");
          setShowUpgrade(true);
        } else {
          toast.error(data.error || "Failed to generate image");
        }
        return;
      }

      setCurrentImage(data.imageUrl);
      refreshBalance();
      toast.success("Image generated successfully!");
    } catch (error) {
      console.error("Error generating image:", error);
      toast.error("Failed to generate image");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!currentImage) return;

    try {
      const link = document.createElement("a");
      link.href = currentImage;
      link.download = `virtual-studio-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Image downloaded!");
    } catch (error) {
      console.error("Error downloading image:", error);
      toast.error("Failed to download image!");
    }
  };

  const handleCopyPrompt = () => {
    navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Prompt copied!");
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-purple-50 via-white to-pink-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-xl bg-linear-to-br from-purple-500 to-pink-500">
              <ImageIcon className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Virtual Studio
              </h1>
              <p className="text-gray-600">
                AI-powered image generation for product photography & brand
                assets
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
            <Sparkles className="w-4 h-4 text-purple-500" />
            <span>{featureInfo.creditsPerUse} credits per generation</span>
            <span className="mx-2">•</span>
            <span>{balance?.totalAvailable || 0} credits available</span>
          </div>
        </motion.div>

        {/* Upgrade Prompt Modal */}
        <AnimatePresence>
          {showUpgrade && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
              onClick={() => setShowUpgrade(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl p-8 max-w-md mx-4 shadow-2xl"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-linear-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center">
                    <Crown className="w-6 h-6 text-white" />
                  </div>
                  <button
                    onClick={() => setShowUpgrade(false)}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5 text-gray-500" />
                  </button>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Need More Credits
                </h3>
                <p className="text-gray-600 mb-6">{upgradeReason}</p>
                <div className="flex gap-3">
                  <Link href="/pricing" className="flex-1">
                    <Button className="w-full bg-linear-to-r from-purple-600 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white">
                      View Plans
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    onClick={() => setShowUpgrade(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left: Controls */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Prompt Input */}
            <div className="glass-card-strong rounded-2xl p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Describe your image
              </label>
              <div className="relative">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="A professional product photo of a luxury watch on a marble surface..."
                  className="w-full h-32 px-4 py-3 rounded-xl border border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 resize-none transition-all"
                />
                <button
                  onClick={handleCopyPrompt}
                  className="absolute top-3 right-3 p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-green-500" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              </div>

              {/* Negative Prompt */}
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-600 mb-2">
                  Negative prompt (optional)
                </label>
                <Input
                  value={negativePrompt}
                  onChange={(e) => setNegativePrompt(e.target.value)}
                  placeholder="blurry, low quality, distorted..."
                  className="rounded-xl"
                />
              </div>
            </div>

            {/* Style Presets */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Layers className="w-5 h-5 text-purple-500" />
                <h3 className="font-semibold text-gray-900">Style Preset</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {STYLE_PRESETS.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setStylePreset(style.id)}
                    className={`p-3 rounded-xl border-2 transition-all text-left ${
                      stylePreset === style.id
                        ? "border-purple-500 bg-purple-50"
                        : "border-gray-200 hover:border-purple-300"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{style.emoji}</span>
                      <div>
                        <p className="font-medium text-sm text-gray-900">
                          {style.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {style.description}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Grid3X3 className="w-5 h-5 text-purple-500" />
                <h3 className="font-semibold text-gray-900">Aspect Ratio</h3>
              </div>
              <div className="flex flex-wrap gap-3">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio.id}
                    onClick={() => setAspectRatio(ratio.id)}
                    className={`px-4 py-3 rounded-xl border-2 transition-all ${
                      aspectRatio === ratio.id
                        ? "border-purple-500 bg-purple-50"
                        : "border-gray-200 hover:border-purple-300"
                    }`}
                  >
                    <span className="text-lg mr-2">{ratio.icon}</span>
                    <span className="font-medium text-sm">{ratio.name}</span>
                    <p className="text-xs text-gray-500">{ratio.dimensions}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim() || !hasCredits}
              className="w-full h-14 rounded-xl bg-linear-to-r from-purple-600 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold text-lg shadow-lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Generate Image ({featureInfo.creditsPerUse} credits)
                </>
              )}
            </Button>
          </motion.div>

          {/* Right: Preview & History */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Current Image Preview */}
            <div className="glass-card-strong rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Generated Image</h3>
                {currentImage && (
                  <div className="flex gap-2">
                    <button
                      onClick={handleDownload}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Download className="w-5 h-5 text-gray-600" />
                    </button>
                    <button
                      onClick={() => setCurrentImage(null)}
                      className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-5 h-5 text-gray-600" />
                    </button>
                  </div>
                )}
              </div>

              <div className="aspect-square rounded-xl bg-gray-100 overflow-hidden">
                {isGenerating ? (
                  <div className="w-full h-full flex flex-col items-center justify-center">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-full border-4 border-purple-200 border-t-purple-500 animate-spin" />
                      <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-purple-500" />
                    </div>
                    <p className="mt-4 text-gray-500 font-medium">
                      Creating your image...
                    </p>
                  </div>
                ) : currentImage ? (
                  <Image
                    src={currentImage}
                    alt="Generated image"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                    <ImageIcon className="w-16 h-16 mb-4" />
                    <p className="font-medium">Your image will appear here</p>
                    <p className="text-sm">Enter a prompt and click Generate</p>
                  </div>
                )}
              </div>
            </div>

            {/* History Toggle */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`w-4 h-4 ${showHistory ? "rotate-180" : ""} transition-transform`}
              />
              {showHistory ? "Hide History" : "Show Generation History"}
            </button>

            {/* History Grid */}
            <AnimatePresence>
              {showHistory && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="glass-card rounded-2xl p-6 overflow-hidden"
                >
                  <h3 className="font-semibold text-gray-900 mb-4">
                    Recent Generations
                  </h3>
                  {generations.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">
                      No generations yet
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 gap-3">
                      {generations.slice(0, 9).map((gen) => (
                        <button
                          key={gen.id}
                          onClick={() => {
                            setCurrentImage(gen.image_url);
                            setPrompt(gen.prompt);
                            setStylePreset(gen.style_preset);
                            setAspectRatio(gen.aspect_ratio);
                          }}
                          className="aspect-square rounded-lg overflow-hidden bg-gray-100 hover:ring-2 hover:ring-purple-500 transition-all"
                        >
                          <Image
                            src={gen.image_url}
                            alt={gen.prompt}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
