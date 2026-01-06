"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Music,
  Sparkles,
  Download,
  Loader2,
  RefreshCw,
  Play,
  Pause,
  SkipBack,
  Volume2,
  VolumeX,
  Crown,
  ArrowRight,
  X,
  Wand2,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreditBalance } from "../CreditContext";
import { FEATURE_INFO } from "@/lib/credits/constants";
import { toast } from "sonner";

// Genre options
const GENRES = [
  { id: "lofi", name: "Lo-Fi", emoji: "🎧" },
  { id: "cinematic", name: "Cinematic", emoji: "🎬" },
  { id: "corporate", name: "Corporate", emoji: "💼" },
  { id: "ambient", name: "Ambient", emoji: "🌊" },
  { id: "electronic", name: "Electronic", emoji: "⚡" },
  { id: "acoustic", name: "Acoustic", emoji: "🎸" },
  { id: "jazz", name: "Jazz", emoji: "🎷" },
  { id: "classical", name: "Classical", emoji: "🎻" },
  { id: "pop", name: "Pop", emoji: "🎤" },
  { id: "rock", name: "Rock", emoji: "🎸" },
];

// Mood options
const MOODS = [
  { id: "upbeat", name: "Upbeat", color: "bg-yellow-100 text-yellow-700" },
  { id: "calm", name: "Calm", color: "bg-blue-100 text-blue-700" },
  { id: "dramatic", name: "Dramatic", color: "bg-red-100 text-red-700" },
  { id: "inspiring", name: "Inspiring", color: "bg-green-100 text-green-700" },
  {
    id: "melancholic",
    name: "Melancholic",
    color: "bg-purple-100 text-purple-700",
  },
  {
    id: "energetic",
    name: "Energetic",
    color: "bg-orange-100 text-orange-700",
  },
  { id: "relaxing", name: "Relaxing", color: "bg-teal-100 text-teal-700" },
  {
    id: "mysterious",
    name: "Mysterious",
    color: "bg-indigo-100 text-indigo-700",
  },
];

// Duration options
const DURATIONS = [
  { seconds: 15, label: "15s" },
  { seconds: 30, label: "30s" },
  { seconds: 60, label: "1m" },
  { seconds: 90, label: "1.5m" },
  { seconds: 120, label: "2m" },
];

interface Generation {
  id: string;
  prompt: string;
  genre: string;
  mood: string;
  tempo_bpm: number;
  duration_seconds: number;
  audio_url: string;
  created_at: string;
}

export default function AudioLabPage() {
  const { balance, refreshBalance } = useCreditBalance();
  const [prompt, setPrompt] = useState("");
  const [genre, setGenre] = useState("ambient");
  const [mood, setMood] = useState("calm");
  const [tempo, setTempo] = useState(100);
  const [duration, setDuration] = useState(30);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentAudio, setCurrentAudio] = useState<string | null>(null);
  const [generations, setGenerations] = useState<Generation[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");

  // Audio player state
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  const featureInfo = FEATURE_INFO.audio_lab;
  const hasCredits =
    (balance?.totalAvailable || 0) >= featureInfo.creditsPerUse;

  // Fetch generation history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch("/api/ai/audio/generate?limit=10");
        if (res.ok) {
          const data = await res.json();
          setGenerations(data.generations || []);
        }
      } catch (error) {
        console.error("Error fetching history:", error);
      }
    };
    fetchHistory();
  }, [currentAudio]);

  // Audio player event handlers
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setAudioDuration(audio.duration);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [currentAudio]);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a description");
      return;
    }

    if (!hasCredits) {
      setUpgradeReason("You need more credits to generate audio.");
      setShowUpgrade(true);
      return;
    }

    setIsGenerating(true);

    try {
      const res = await fetch("/api/ai/audio/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          genre,
          mood,
          tempoBpm: tempo,
          durationSeconds: duration,
          audioType: "music",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setUpgradeReason(data.error || "Upgrade required");
          setShowUpgrade(true);
        } else {
          toast.error(data.error || "Failed to generate audio");
        }
        return;
      }

      setCurrentAudio(data.audioUrl);
      refreshBalance();
      toast.success("Audio generated successfully!");

      if (data.demoMode) {
        toast.info("Demo mode - playing sample audio");
      }
    } catch (error) {
      console.error("Error generating audio:", error);
      toast.error("Failed to generate audio");
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleDownload = async () => {
    if (!currentAudio) return;

    try {
      if (currentAudio.startsWith("data:")) {
        const link = document.createElement("a");
        link.href = currentAudio;
        link.download = `audio-lab-${Date.now()}.mp3`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        window.open(currentAudio, "_blank");
      }
      toast.success("Downloading audio...");
    } catch (error) {
      console.error("Error downloading audio:", error);
      toast.error("Failed to download audio!");
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-pink-50 via-white to-orange-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-xl bg-linear-to-br from-pink-500 to-orange-500">
              <Music className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Audio Lab</h1>
              <p className="text-gray-600">
                AI-powered music and audio generation for your content
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
            <Sparkles className="w-4 h-4 text-pink-500" />
            <span>{featureInfo.creditsPerUse} credits per generation</span>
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
                  <div className="w-12 h-12 bg-linear-to-br from-pink-500 to-orange-500 rounded-xl flex items-center justify-center">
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
                    <Button className="w-full bg-linear-to-r from-pink-600 to-orange-500 hover:from-pink-700 hover:to-orange-600 text-white">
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
                Describe Your Audio
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Uplifting background music for a product launch video..."
                className="w-full h-24 px-4 py-3 rounded-xl border border-gray-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 resize-none transition-all"
              />
            </div>

            {/* Genre Selection */}
            <div className="glass-card rounded-2xl p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Genre
              </label>
              <div className="grid grid-cols-5 gap-2">
                {GENRES.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => setGenre(g.id)}
                    className={`p-2 rounded-xl border-2 transition-all text-center ${
                      genre === g.id
                        ? "border-pink-500 bg-pink-50"
                        : "border-gray-200 hover:border-pink-300"
                    }`}
                  >
                    <span className="text-xl block mb-1">{g.emoji}</span>
                    <span className="text-xs font-medium">{g.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Mood Selection */}
            <div className="glass-card rounded-2xl p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Mood
              </label>
              <div className="flex flex-wrap gap-2">
                {MOODS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMood(m.id)}
                    className={`px-3 py-2 rounded-full text-sm font-medium transition-all ${
                      mood === m.id
                        ? `${m.color} ring-2 ring-offset-1`
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Tempo Slider */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-gray-700">
                  Tempo
                </label>
                <span className="text-sm font-bold text-pink-600">
                  {tempo} BPM
                </span>
              </div>
              <input
                type="range"
                min={60}
                max={180}
                value={tempo}
                onChange={(e) => setTempo(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-pink-500"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Slow (60)</span>
                <span>Fast (180)</span>
              </div>
            </div>

            {/* Duration */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="w-5 h-5 text-pink-500" />
                <label className="text-sm font-semibold text-gray-700">
                  Duration
                </label>
              </div>
              <div className="flex gap-2">
                {DURATIONS.map((d) => (
                  <button
                    key={d.seconds}
                    onClick={() => setDuration(d.seconds)}
                    className={`flex-1 py-3 rounded-xl border-2 transition-all font-medium ${
                      duration === d.seconds
                        ? "border-pink-500 bg-pink-50 text-pink-700"
                        : "border-gray-200 hover:border-pink-300"
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim() || !hasCredits}
              className="w-full h-14 rounded-xl bg-linear-to-r from-pink-600 to-orange-500 hover:from-pink-700 hover:to-orange-600 text-white font-semibold text-lg shadow-lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Generate Audio ({featureInfo.creditsPerUse} credits)
                </>
              )}
            </Button>
          </motion.div>

          {/* Right: Player & History */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Audio Player */}
            <div className="glass-card-strong rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Audio Player</h3>
                {currentAudio && (
                  <button
                    onClick={handleDownload}
                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Download className="w-5 h-5 text-gray-600" />
                  </button>
                )}
              </div>

              <div className="bg-linear-to-br from-gray-900 to-gray-800 rounded-2xl p-6">
                {currentAudio ? (
                  <>
                    <audio
                      ref={audioRef}
                      src={currentAudio}
                      preload="metadata"
                    />

                    {/* Waveform Visualization (placeholder) */}
                    <div className="h-24 mb-6 flex items-center justify-center gap-1">
                      {Array.from({ length: 40 }).map((_, i) => (
                        <motion.div
                          key={i}
                          className="w-1.5 bg-linear-to-t from-pink-500 to-orange-400 rounded-full"
                          animate={{
                            height: isPlaying
                              ? [20, 40 + Math.random() * 40, 20]
                              : 20,
                          }}
                          transition={{
                            duration: 0.4,
                            repeat: Infinity,
                            delay: i * 0.02,
                          }}
                        />
                      ))}
                    </div>

                    {/* Progress Bar */}
                    <input
                      type="range"
                      min={0}
                      max={audioDuration || 100}
                      value={currentTime}
                      onChange={handleSeek}
                      className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-pink-500 mb-4"
                    />

                    <div className="flex justify-between text-sm text-gray-400 mb-4">
                      <span>{formatTime(currentTime)}</span>
                      <span>{formatTime(audioDuration)}</span>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center justify-center gap-4">
                      <button
                        onClick={() => {
                          if (audioRef.current) {
                            audioRef.current.currentTime = 0;
                          }
                        }}
                        className="p-3 hover:bg-white/10 rounded-full transition-colors"
                      >
                        <SkipBack className="w-5 h-5 text-white" />
                      </button>
                      <button
                        onClick={togglePlay}
                        className="p-4 bg-linear-to-r from-pink-500 to-orange-500 rounded-full hover:scale-105 transition-transform"
                      >
                        {isPlaying ? (
                          <Pause className="w-6 h-6 text-white" />
                        ) : (
                          <Play className="w-6 h-6 text-white ml-0.5" />
                        )}
                      </button>
                      <button
                        onClick={toggleMute}
                        className="p-3 hover:bg-white/10 rounded-full transition-colors"
                      >
                        {isMuted ? (
                          <VolumeX className="w-5 h-5 text-white" />
                        ) : (
                          <Volume2 className="w-5 h-5 text-white" />
                        )}
                      </button>
                    </div>
                  </>
                ) : isGenerating ? (
                  <div className="h-48 flex flex-col items-center justify-center">
                    <div className="relative mb-4">
                      <div className="w-16 h-16 rounded-full border-4 border-pink-400 border-t-transparent animate-spin" />
                      <Music className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-pink-400" />
                    </div>
                    <p className="text-white font-medium">
                      Creating your audio...
                    </p>
                  </div>
                ) : (
                  <div className="h-48 flex flex-col items-center justify-center text-gray-400">
                    <Music className="w-12 h-12 mb-4" />
                    <p className="font-medium">Your audio will play here</p>
                    <p className="text-sm">
                      Describe what you want and click Generate
                    </p>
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
                    Recent Audio
                  </h3>
                  {generations.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">
                      No audio yet
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {generations.slice(0, 5).map((gen) => (
                        <button
                          key={gen.id}
                          onClick={() => setCurrentAudio(gen.audio_url)}
                          className="w-full p-3 rounded-xl border border-gray-200 hover:border-pink-300 transition-all text-left flex items-center gap-3"
                        >
                          <div className="w-10 h-10 rounded-lg bg-linear-to-br from-pink-500 to-orange-500 flex items-center justify-center shrink-0">
                            <Music className="w-5 h-5 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {gen.prompt}
                            </p>
                            <p className="text-xs text-gray-500">
                              {gen.genre} • {gen.mood} • {gen.duration_seconds}s
                            </p>
                          </div>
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
