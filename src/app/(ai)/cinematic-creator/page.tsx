"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Film,
  Sparkles,
  Download,
  Loader2,
  RefreshCw,
  Play,
  Wand2,
  Clock,
  Palette,
  Crown,
  ArrowRight,
  X,
  ImageIcon,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreditBalance } from "../CreditContext";
import { FEATURE_INFO } from "@/lib/credits/constants";
import { toast } from "sonner";

// Video style presets
const VIDEO_STYLES = [
  {
    id: "commercial",
    name: "Commercial",
    emoji: "📺",
    description: "Professional marketing video",
  },
  {
    id: "social_reel",
    name: "Social Reel",
    emoji: "📱",
    description: "Vertical, fast-paced",
  },
  {
    id: "explainer",
    name: "Explainer",
    emoji: "💡",
    description: "Educational, informative",
  },
  {
    id: "broll",
    name: "B-Roll",
    emoji: "🎬",
    description: "Cinematic ambient footage",
  },
  {
    id: "product_showcase",
    name: "Product",
    emoji: "🛍️",
    description: "360° product views",
  },
  {
    id: "lifestyle",
    name: "Lifestyle",
    emoji: "🌿",
    description: "Natural, aspirational",
  },
];

// Duration options
const DURATION_OPTIONS = [
  { seconds: 5, label: "5s", description: "Quick teaser" },
  { seconds: 8, label: "8s", description: "Social clip" },
  { seconds: 10, label: "10s", description: "Standard" },
  { seconds: 15, label: "15s", description: "Extended" },
];

interface VideoProject {
  id: string;
  prompt: string;
  video_style: string;
  duration_seconds: number;
  source_type: string;
  video_url: string | null;
  thumbnail_url: string | null;
  status: "pending" | "processing" | "completed" | "failed";
  error_message: string | null;
  created_at: string;
}

export default function CinematicCreatorPage() {
  const { balance, refreshBalance } = useCreditBalance();
  const [prompt, setPrompt] = useState("");
  const [videoStyle, setVideoStyle] = useState("commercial");
  const [duration, setDuration] = useState(8);
  const [sourceType, setSourceType] = useState<"text" | "image">("text");
  const [sourceImageUrl, setSourceImageUrl] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentProject, setCurrentProject] = useState<VideoProject | null>(
    null
  );
  const [projects, setProjects] = useState<VideoProject[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

  const featureInfo = FEATURE_INFO.cinematic_creator;
  const hasCredits =
    (balance?.totalAvailable || 0) >= featureInfo.creditsPerUse;

  // Fetch project history
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await fetch("/api/ai/video/generate?limit=10");
        if (res.ok) {
          const data = await res.json();
          setProjects(data.projects || []);
        }
      } catch (error) {
        console.error("Error fetching projects:", error);
      }
    };
    fetchProjects();
  }, [currentProject?.status]);

  // Poll for project status while processing
  useEffect(() => {
    if (currentProject?.status !== "processing") return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/ai/video/generate?projectId=${currentProject.id}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.project) {
            setCurrentProject(data.project);
            if (data.project.status === "completed") {
              toast.success("Video generated successfully!");
              refreshBalance();
            } else if (data.project.status === "failed") {
              toast.error(
                data.project.error_message || "Video generation failed"
              );
            }
          }
        }
      } catch (error) {
        console.error("Error polling status:", error);
      }
    }, 10000);

    return () => clearInterval(pollInterval);
  }, [currentProject?.id, currentProject?.status, refreshBalance]);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a prompt");
      return;
    }

    if (!hasCredits) {
      setUpgradeReason("You need more credits to generate videos.");
      setShowUpgrade(true);
      return;
    }

    setIsGenerating(true);

    try {
      const res = await fetch("/api/ai/video/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          videoStyle,
          durationSeconds: duration,
          sourceImageUrl: sourceType === "image" ? sourceImageUrl : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setUpgradeReason(data.error || "Upgrade required");
          setShowUpgrade(true);
        } else {
          toast.error(data.error || "Failed to start video generation");
        }
        return;
      }

      // Set current project to track status
      setCurrentProject({
        id: data.projectId,
        prompt,
        video_style: videoStyle,
        duration_seconds: duration,
        source_type: sourceType,
        video_url: data.videoUrl || null,
        thumbnail_url: null,
        status: data.status === "completed" ? "completed" : "processing",
        error_message: null,
        created_at: new Date().toISOString(),
      });

      if (data.status === "completed") {
        toast.success("Video generated successfully!");
        refreshBalance();
      } else {
        toast.success("Video generation started! This may take a few minutes.");
      }
    } catch (error) {
      console.error("Error generating video:", error);
      toast.error("Failed to generate video");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!currentProject?.video_url) return;

    try {
      window.open(currentProject.video_url, "_blank");
      toast.success("Opening video in new tab...");
    } catch (error) {
      console.error("Error downloading video:", error);
      toast.error("Failed to download video!");
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 via-white to-purple-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-xl bg-linear-to-br from-blue-500 to-purple-500">
              <Film className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Cinematic Creator
              </h1>
              <p className="text-gray-600">
                AI-powered video generation for commercials & social content
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
            <Sparkles className="w-4 h-4 text-blue-500" />
            <span>{featureInfo.creditsPerUse} credits per video</span>
            <span className="mx-2">•</span>
            <span>{balance?.totalAvailable || 0} credits available</span>
          </div>
        </motion.div>

        {/* Upgrade Modal */}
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
                  <div className="w-12 h-12 bg-linear-to-br from-blue-500 to-purple-500 rounded-xl flex items-center justify-center">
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
                    <Button className="w-full bg-linear-to-r from-blue-600 to-purple-500 hover:from-blue-700 hover:to-purple-600 text-white">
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
            {/* Source Type Toggle */}
            <div className="glass-card-strong rounded-2xl p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Generation Mode
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSourceType("text")}
                  className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                    sourceType === "text"
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-blue-300"
                  }`}
                >
                  <FileText
                    className={`w-5 h-5 ${sourceType === "text" ? "text-blue-500" : "text-gray-400"}`}
                  />
                  <div className="text-left">
                    <p className="font-medium text-sm">Text to Video</p>
                    <p className="text-xs text-gray-500">
                      Generate from prompt
                    </p>
                  </div>
                </button>
                <button
                  onClick={() => setSourceType("image")}
                  className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                    sourceType === "image"
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-blue-300"
                  }`}
                >
                  <ImageIcon
                    className={`w-5 h-5 ${sourceType === "image" ? "text-blue-500" : "text-gray-400"}`}
                  />
                  <div className="text-left">
                    <p className="font-medium text-sm">Image to Video</p>
                    <p className="text-xs text-gray-500">Animate an image</p>
                  </div>
                </button>
              </div>
            </div>

            {/* Prompt Input */}
            <div className="glass-card-strong rounded-2xl p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Video Description
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A sleek smartphone rotating 360 degrees on a minimalist white surface with soft shadows..."
                className="w-full h-28 px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 resize-none transition-all"
              />

              {sourceType === "image" && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-gray-600 mb-2">
                    Source Image URL
                  </label>
                  <input
                    type="url"
                    value={sourceImageUrl}
                    onChange={(e) => setSourceImageUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all"
                  />
                </div>
              )}
            </div>

            {/* Video Style */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-5 h-5 text-blue-500" />
                <h3 className="font-semibold text-gray-900">Video Style</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {VIDEO_STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setVideoStyle(style.id)}
                    className={`p-3 rounded-xl border-2 transition-all text-left ${
                      videoStyle === style.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-blue-300"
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

            {/* Duration */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-blue-500" />
                <h3 className="font-semibold text-gray-900">Duration</h3>
              </div>
              <div className="flex gap-3">
                {DURATION_OPTIONS.map((opt) => (
                  <button
                    key={opt.seconds}
                    onClick={() => setDuration(opt.seconds)}
                    className={`flex-1 py-3 px-4 rounded-xl border-2 transition-all ${
                      duration === opt.seconds
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-blue-300"
                    }`}
                  >
                    <p className="font-bold text-lg">{opt.label}</p>
                    <p className="text-xs text-gray-500">{opt.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={
                isGenerating ||
                !prompt.trim() ||
                !hasCredits ||
                currentProject?.status === "processing"
              }
              className="w-full h-14 rounded-xl bg-linear-to-r from-blue-600 to-purple-500 hover:from-blue-700 hover:to-purple-600 text-white font-semibold text-lg shadow-lg"
            >
              {isGenerating || currentProject?.status === "processing" ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  {currentProject?.status === "processing"
                    ? "Generating... (may take 2-5 min)"
                    : "Starting..."}
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Generate Video ({featureInfo.creditsPerUse} credits)
                </>
              )}
            </Button>
          </motion.div>

          {/* Right: Preview */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Video Preview */}
            <div className="glass-card-strong rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Generated Video</h3>
                {currentProject?.video_url && (
                  <button
                    onClick={handleDownload}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Download className="w-5 h-5 text-gray-600" />
                  </button>
                )}
              </div>

              <div className="aspect-video rounded-xl bg-gray-900 overflow-hidden relative">
                {currentProject?.status === "processing" ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white">
                    <div className="relative mb-4">
                      <div className="w-16 h-16 rounded-full border-4 border-blue-400 border-t-transparent animate-spin" />
                      <Film className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-blue-400" />
                    </div>
                    <p className="font-medium">Generating your video...</p>
                    <p className="text-sm text-gray-400 mt-1">
                      This usually takes 2-5 minutes
                    </p>
                  </div>
                ) : currentProject?.video_url ? (
                  <video
                    src={currentProject.video_url}
                    className="w-full h-full object-contain"
                    controls
                    autoPlay
                    loop
                  />
                ) : currentProject?.status === "failed" ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-white">
                    <X className="w-12 h-12 text-red-400 mb-4" />
                    <p className="font-medium">Generation Failed</p>
                    <p className="text-sm text-gray-400 mt-1">
                      {currentProject.error_message || "Please try again"}
                    </p>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                    <Film className="w-16 h-16 mb-4" />
                    <p className="font-medium">Your video will appear here</p>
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

            {/* History */}
            <AnimatePresence>
              {showHistory && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="glass-card rounded-2xl p-6 overflow-hidden"
                >
                  <h3 className="font-semibold text-gray-900 mb-4">
                    Recent Videos
                  </h3>
                  {projects.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">
                      No videos yet
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {projects.slice(0, 5).map((project) => (
                        <button
                          key={project.id}
                          onClick={() => setCurrentProject(project)}
                          className="w-full p-3 rounded-xl border border-gray-200 hover:border-blue-300 transition-all text-left flex items-center gap-3"
                        >
                          <div className="w-16 h-10 rounded bg-gray-900 flex items-center justify-center shrink-0">
                            {project.status === "completed" ? (
                              <Play className="w-4 h-4 text-white" />
                            ) : project.status === "processing" ? (
                              <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
                            ) : (
                              <X className="w-4 h-4 text-red-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {project.prompt}
                            </p>
                            <p className="text-xs text-gray-500">
                              {project.video_style} • {project.duration_seconds}
                              s
                            </p>
                          </div>
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${
                              project.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : project.status === "processing"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            {project.status}
                          </span>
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
