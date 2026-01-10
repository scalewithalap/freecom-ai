"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lightbulb,
  Search,
  Loader2,
  Target,
  TrendingUp,
  Users,
  Clock,
  Settings,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Sparkles,
  BarChart3,
  Shield,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreditBalance } from "../CreditContext";
import { UpgradePrompt } from "@/components/credits";
import { toast } from "sonner";

interface AuditReport {
  overallScore: number;
  letterGrade: string;
  oneLiner: string;
  marketAnalysis?: {
    score: number;
    marketSize: string;
    growthTrend: string;
    keyInsights: string[];
  };
  competitionLandscape?: {
    score: number;
    existingPlayers: string[];
    competitiveAdvantage: string;
    barriers: string;
  };
  timingAssessment?: {
    score: number;
    whyNow: string;
    marketReadiness: string;
    technologyReadiness: string;
  };
  feasibilityCheck?: {
    score: number;
    technicalComplexity: string;
    resourceRequirements: string;
    timeToMarket: string;
  };
  swotAnalysis?: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  realityCheck?: {
    hardTruths: string[];
    potentialPitfalls: string[];
    survivorBias: string;
  };
  recommendation?: {
    verdict: string;
    confidence: string;
    reasoning: string;
    pivotSuggestions: string[];
    nextSteps: string[];
  };
}

const getScoreColor = (score: number) => {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-yellow-600";
  if (score >= 40) return "text-orange-500";
  return "text-red-500";
};

const getScoreBg = (score: number) => {
  if (score >= 80) return "bg-green-100";
  if (score >= 60) return "bg-yellow-100";
  if (score >= 40) return "bg-orange-100";
  return "bg-red-100";
};

const getVerdictConfig = (verdict: string) => {
  switch (verdict?.toUpperCase()) {
    case "GO":
      return {
        icon: CheckCircle,
        color: "text-green-600",
        bg: "bg-green-100",
        label: "GO",
      };
    case "PIVOT":
      return {
        icon: AlertTriangle,
        color: "text-yellow-600",
        bg: "bg-yellow-100",
        label: "PIVOT",
      };
    case "STOP":
      return {
        icon: XCircle,
        color: "text-red-600",
        bg: "bg-red-100",
        label: "STOP",
      };
    default:
      return {
        icon: AlertTriangle,
        color: "text-gray-600",
        bg: "bg-gray-100",
        label: verdict,
      };
  }
};

function ScoreRing({ score, size = 120 }: { score: number; size?: number }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 100) * circumference;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="transform -rotate-90" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#e5e7eb"
          strokeWidth="10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={
            score >= 80
              ? "#22c55e"
              : score >= 60
                ? "#eab308"
                : score >= 40
                  ? "#f97316"
                  : "#ef4444"
          }
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - progress}
          strokeLinecap="round"
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-3xl font-bold ${getScoreColor(score)}`}>
          {score}
        </span>
        <span className="text-xs text-gray-500">/100</span>
      </div>
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  score,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: React.ElementType;
  score?: number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
            <Icon className="w-5 h-5 text-purple-600" />
          </div>
          <span className="font-semibold text-gray-900">{title}</span>
        </div>
        <div className="flex items-center gap-3">
          {score !== undefined && (
            <span
              className={`px-2 py-1 rounded-full text-sm font-medium ${getScoreBg(score)} ${getScoreColor(score)}`}
            >
              {score}/100
            </span>
          )}
          {isOpen ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-2 border-t border-gray-100">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function IdeaAuditorPage() {
  const router = useRouter();
  const { balance, refreshBalance } = useCreditBalance();
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaDescription, setIdeaDescription] = useState("");
  const [targetMarket, setTargetMarket] = useState("");
  const [problemSolved, setProblemSolved] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [searchResultsUsed, setSearchResultsUsed] = useState(0);

  const handleAnalyze = async () => {
    if (!ideaTitle.trim() || !ideaDescription.trim()) {
      toast.error("Please provide at least a title and description");
      return;
    }

    setIsAnalyzing(true);
    setReport(null);

    try {
      const response = await fetch("/api/ai/idea-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ideaTitle,
          ideaDescription,
          targetMarket,
          problemSolved,
        }),
      });

      const data = await response.json();

      // Handle access control errors with toast + upgrade prompt
      if (response.status === 403) {
        if (data.code === "INSUFFICIENT_CREDITS") {
          toast.error("Insufficient Credits", {
            description: "This audit requires 2 credits.",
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
        toast.error(data.error || "Failed to analyze idea");
        return;
      }

      if (data.audit) {
        setReport(data.audit);
        setSearchResultsUsed(data.searchResultsUsed || 0);
        refreshBalance();
        toast.success("Audit complete!");
      }
    } catch (error) {
      console.error("Audit error:", error);
      toast.error("Network Error", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const hasCredits = (balance?.totalAvailable || 0) >= 2;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 rounded-full text-purple-600 text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            AI-Powered Analysis
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
            Startup Idea Auditor
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Get brutally honest, data-backed feedback on your startup idea.
            We&apos;ll analyze market trends, competition, and feasibility using
            realtime web data.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 text-sm text-gray-500">
            <Zap className="w-4 h-4 text-purple-500" />
            Uses 2 AI Credits per audit
          </div>
        </div>

        {/* Credit Check */}
        {!hasCredits && (
          <div className="mb-8">
            <UpgradePrompt
              currentTier={balance?.currentTier || "free"}
              creditsRemaining={balance?.totalAvailable || 0}
              variant="card"
              feature="Startup Idea Auditor"
            />
          </div>
        )}

        {/* Input Form */}
        {!report && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 mb-8"
          >
            <div className="grid gap-6">
              <div>
                <Label htmlFor="ideaTitle" className="text-sm font-medium">
                  Startup Idea Title *
                </Label>
                <Input
                  id="ideaTitle"
                  value={ideaTitle}
                  onChange={(e) => setIdeaTitle(e.target.value)}
                  placeholder="e.g., AI-powered recipe recommendation app"
                  className="mt-1.5"
                  disabled={isAnalyzing}
                />
              </div>

              <div>
                <Label
                  htmlFor="ideaDescription"
                  className="text-sm font-medium"
                >
                  Describe Your Idea *
                </Label>
                <textarea
                  id="ideaDescription"
                  value={ideaDescription}
                  onChange={(e) => setIdeaDescription(e.target.value)}
                  placeholder="Explain your idea in detail. What does it do? How does it work? What makes it unique?"
                  rows={4}
                  disabled={isAnalyzing}
                  className="mt-1.5 w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 resize-none"
                />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="targetMarket" className="text-sm font-medium">
                    Target Market
                  </Label>
                  <Input
                    id="targetMarket"
                    value={targetMarket}
                    onChange={(e) => setTargetMarket(e.target.value)}
                    placeholder="e.g., Health-conscious millennials, B2B SaaS"
                    className="mt-1.5"
                    disabled={isAnalyzing}
                  />
                </div>
                <div>
                  <Label
                    htmlFor="problemSolved"
                    className="text-sm font-medium"
                  >
                    Problem Being Solved
                  </Label>
                  <Input
                    id="problemSolved"
                    value={problemSolved}
                    onChange={(e) => setProblemSolved(e.target.value)}
                    placeholder="e.g., Decision fatigue when planning meals"
                    className="mt-1.5"
                    disabled={isAnalyzing}
                  />
                </div>
              </div>

              <Button
                onClick={handleAnalyze}
                disabled={
                  isAnalyzing || !hasCredits || !ideaTitle || !ideaDescription
                }
                className="w-full h-12 bg-purple-600 hover:bg-purple-600 text-white font-semibold"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing with Realtime Data...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5 mr-2" />
                    Audit My Idea
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Loading State */}
        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-white rounded-2xl border border-gray-200 p-8 text-center"
          >
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Analyzing Your Idea
            </h3>
            <p className="text-gray-600 mb-6">
              Searching the web for market data, competitors, and trends...
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {[
                "Market research",
                "Competitor analysis",
                "Trend analysis",
                "Feasibility check",
              ].map((step, i) => (
                <span
                  key={step}
                  className="px-3 py-1.5 bg-gray-100 text-gray-600 text-sm rounded-full animate-pulse"
                  style={{ animationDelay: `${i * 200}ms` }}
                >
                  {step}
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Results */}
        {report && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Summary Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <ScoreRing score={report.overallScore} size={140} />
                <div className="flex-1 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                    <span className="text-4xl font-bold text-gray-900">
                      {report.letterGrade}
                    </span>
                    {report.recommendation?.verdict && (
                      <span
                        className={`px-3 py-1 rounded-full text-sm font-bold ${getVerdictConfig(report.recommendation.verdict).bg} ${getVerdictConfig(report.recommendation.verdict).color}`}
                      >
                        {getVerdictConfig(report.recommendation.verdict).label}
                      </span>
                    )}
                  </div>
                  <p className="text-lg text-gray-600">{report.oneLiner}</p>
                  {searchResultsUsed > 0 && (
                    <p className="text-sm text-purple-600 mt-2">
                      ✓ Analysis based on {searchResultsUsed} realtime web
                      sources
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* New Analysis Button */}
            <div className="flex justify-center">
              <Button
                variant="outline"
                onClick={() => {
                  setReport(null);
                  setIdeaTitle("");
                  setIdeaDescription("");
                  setTargetMarket("");
                  setProblemSolved("");
                }}
                className="gap-2"
              >
                <Lightbulb className="w-4 h-4" />
                Analyze Another Idea
              </Button>
            </div>

            {/* Detailed Sections */}
            <div className="space-y-4">
              {report.marketAnalysis && (
                <SectionCard
                  title="Market Analysis"
                  icon={BarChart3}
                  score={report.marketAnalysis.score}
                  defaultOpen
                >
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Market Size</p>
                      <p className="text-gray-900">
                        {report.marketAnalysis.marketSize}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Growth Trend</p>
                      <p className="text-gray-900">
                        {report.marketAnalysis.growthTrend}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-2">Key Insights</p>
                      <ul className="space-y-2">
                        {report.marketAnalysis.keyInsights.map((insight, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-gray-700"
                          >
                            <TrendingUp className="w-4 h-4 mt-0.5 text-purple-500 shrink-0" />
                            {insight}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </SectionCard>
              )}

              {report.competitionLandscape && (
                <SectionCard
                  title="Competition Landscape"
                  icon={Users}
                  score={report.competitionLandscape.score}
                >
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-2">
                        Existing Players
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {report.competitionLandscape.existingPlayers.map(
                          (player, i) => (
                            <span
                              key={i}
                              className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
                            >
                              {player}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Your Potential Advantage
                      </p>
                      <p className="text-gray-900">
                        {report.competitionLandscape.competitiveAdvantage}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Entry Barriers
                      </p>
                      <p className="text-gray-900">
                        {report.competitionLandscape.barriers}
                      </p>
                    </div>
                  </div>
                </SectionCard>
              )}

              {report.timingAssessment && (
                <SectionCard
                  title="Timing Assessment"
                  icon={Clock}
                  score={report.timingAssessment.score}
                >
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Why Now?</p>
                      <p className="text-gray-900">
                        {report.timingAssessment.whyNow}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Market Readiness
                      </p>
                      <p className="text-gray-900">
                        {report.timingAssessment.marketReadiness}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Technology Readiness
                      </p>
                      <p className="text-gray-900">
                        {report.timingAssessment.technologyReadiness}
                      </p>
                    </div>
                  </div>
                </SectionCard>
              )}

              {report.feasibilityCheck && (
                <SectionCard
                  title="Feasibility Check"
                  icon={Settings}
                  score={report.feasibilityCheck.score}
                >
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Technical Complexity
                      </p>
                      <p className="text-gray-900">
                        {report.feasibilityCheck.technicalComplexity}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Resource Requirements
                      </p>
                      <p className="text-gray-900">
                        {report.feasibilityCheck.resourceRequirements}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Time to Market
                      </p>
                      <p className="text-gray-900">
                        {report.feasibilityCheck.timeToMarket}
                      </p>
                    </div>
                  </div>
                </SectionCard>
              )}

              {report.swotAnalysis && (
                <SectionCard title="SWOT Analysis" icon={Target}>
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-green-50 rounded-lg p-4">
                      <h4 className="font-semibold text-green-700 mb-2">
                        Strengths
                      </h4>
                      <ul className="space-y-1">
                        {report.swotAnalysis.strengths.map((s, i) => (
                          <li key={i} className="text-sm text-green-800">
                            • {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-red-50 rounded-lg p-4">
                      <h4 className="font-semibold text-red-700 mb-2">
                        Weaknesses
                      </h4>
                      <ul className="space-y-1">
                        {report.swotAnalysis.weaknesses.map((w, i) => (
                          <li key={i} className="text-sm text-red-800">
                            • {w}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-4">
                      <h4 className="font-semibold text-blue-700 mb-2">
                        Opportunities
                      </h4>
                      <ul className="space-y-1">
                        {report.swotAnalysis.opportunities.map((o, i) => (
                          <li key={i} className="text-sm text-blue-800">
                            • {o}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-orange-50 rounded-lg p-4">
                      <h4 className="font-semibold text-orange-700 mb-2">
                        Threats
                      </h4>
                      <ul className="space-y-1">
                        {report.swotAnalysis.threats.map((t, i) => (
                          <li key={i} className="text-sm text-orange-800">
                            • {t}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </SectionCard>
              )}

              {report.realityCheck && (
                <SectionCard title="Reality Check" icon={AlertTriangle}>
                  <div className="space-y-4">
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h4 className="font-semibold text-red-700 mb-2">
                        Hard Truths
                      </h4>
                      <ul className="space-y-2">
                        {report.realityCheck.hardTruths.map((truth, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2 text-sm text-red-800"
                          >
                            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                            {truth}
                          </li>
                        ))}
                      </ul>
                    </div>
                    {report.realityCheck.survivorBias && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">
                          What Most People Miss
                        </p>
                        <p className="text-gray-900">
                          {report.realityCheck.survivorBias}
                        </p>
                      </div>
                    )}
                  </div>
                </SectionCard>
              )}

              {report.recommendation && (
                <SectionCard
                  title="Final Recommendation"
                  icon={Shield}
                  defaultOpen
                >
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      {(() => {
                        const config = getVerdictConfig(
                          report.recommendation.verdict
                        );
                        const VerdictIcon = config.icon;
                        return (
                          <>
                            <div className={`p-3 rounded-xl ${config.bg}`}>
                              <VerdictIcon
                                className={`w-8 h-8 ${config.color}`}
                              />
                            </div>
                            <div>
                              <p
                                className={`text-2xl font-bold ${config.color}`}
                              >
                                {config.label}
                              </p>
                              <p className="text-sm text-gray-500">
                                Confidence: {report.recommendation.confidence}
                              </p>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    <p className="text-gray-700">
                      {report.recommendation.reasoning}
                    </p>

                    {report.recommendation.pivotSuggestions?.length > 0 && (
                      <div>
                        <p className="text-sm text-gray-500 mb-2">
                          Pivot Suggestions
                        </p>
                        <ul className="space-y-1">
                          {report.recommendation.pivotSuggestions.map(
                            (s, i) => (
                              <li key={i} className="text-gray-700">
                                • {s}
                              </li>
                            )
                          )}
                        </ul>
                      </div>
                    )}

                    <div className="mt-4 p-4 bg-purple-50 rounded-xl">
                      <h4 className="font-semibold text-purple-900 mb-3">
                        Recommended Next Steps
                      </h4>
                      <ol className="space-y-2">
                        {report.recommendation.nextSteps.map((step, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 text-purple-800"
                          >
                            <span className="shrink-0 w-6 h-6 bg-purple-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                              {i + 1}
                            </span>
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </SectionCard>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
