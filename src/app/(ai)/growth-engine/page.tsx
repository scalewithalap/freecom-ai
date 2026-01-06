"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Sparkles,
  Loader2,
  RefreshCw,
  Globe,
  AlertTriangle,
  CheckCircle,
  Target,
  TrendingUp,
  Zap,
  FileText,
  Crown,
  ArrowRight,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreditBalance } from "../CreditContext";
import { FEATURE_INFO } from "@/lib/credits/constants";
import { toast } from "sonner";

interface TechnicalIssue {
  severity: "critical" | "warning" | "info";
  issue: string;
  recommendation: string;
}

interface ContentRec {
  priority: "high" | "medium" | "low";
  recommendation: string;
  impact: string;
}

interface KeywordOpp {
  keyword: string;
  difficulty: string;
  relevance: string;
  volume: string;
}

interface QuickWin {
  action: string;
  effort: string;
  impact: string;
}

interface AuditResult {
  id: string;
  target_url: string;
  overall_score: number;
  technical_score: number;
  content_score: number;
  keyword_score: number;
  technical_issues: TechnicalIssue[];
  content_recommendations: ContentRec[];
  keyword_opportunities: KeywordOpp[];
  competitor_analysis: { insights: any[]; quickWins: QuickWin[] };
  full_report: any;
  status: string;
  created_at: string;
}

export default function GrowthEnginePage() {
  const { balance, refreshBalance } = useCreditBalance();
  const [targetUrl, setTargetUrl] = useState("");
  const [competitorUrls, setCompetitorUrls] = useState<string[]>([]);
  const [newCompetitor, setNewCompetitor] = useState("");
  const [isAuditing, setIsAuditing] = useState(false);
  const [currentAudit, setCurrentAudit] = useState<AuditResult | null>(null);
  const [audits, setAudits] = useState<AuditResult[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState("");
  const [activeTab, setActiveTab] = useState<
    "overview" | "technical" | "content" | "keywords"
  >("overview");

  const featureInfo = FEATURE_INFO.growth_engine;
  const hasCredits =
    (balance?.totalAvailable || 0) >= featureInfo.creditsPerUse;

  // Fetch audit history
  useEffect(() => {
    const fetchAudits = async () => {
      try {
        const res = await fetch("/api/ai/seo-audit?limit=10");
        if (res.ok) {
          const data = await res.json();
          setAudits(data.audits || []);
        }
      } catch (error) {
        console.error("Error fetching audits:", error);
      }
    };
    fetchAudits();
  }, [currentAudit?.status]);

  const handleAddCompetitor = () => {
    if (newCompetitor && competitorUrls.length < 3) {
      setCompetitorUrls([...competitorUrls, newCompetitor]);
      setNewCompetitor("");
    }
  };

  const handleRemoveCompetitor = (index: number) => {
    setCompetitorUrls(competitorUrls.filter((_, i) => i !== index));
  };

  const handleAudit = async () => {
    if (!targetUrl.trim()) {
      toast.error("Please enter a website URL");
      return;
    }

    // Validate URL
    try {
      new URL(
        targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`
      );
    } catch {
      toast.error("Please enter a valid URL");
      return;
    }

    if (!hasCredits) {
      setUpgradeReason("You need more credits to run SEO audits.");
      setShowUpgrade(true);
      return;
    }

    setIsAuditing(true);

    try {
      const res = await fetch("/api/ai/seo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUrl: targetUrl.startsWith("http")
            ? targetUrl
            : `https://${targetUrl}`,
          competitorUrls,
          auditType: "full",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 403) {
          setUpgradeReason(data.error || "Upgrade required");
          setShowUpgrade(true);
        } else {
          toast.error(data.error || "Failed to run SEO audit");
        }
        return;
      }

      // Fetch full audit details
      const auditRes = await fetch(`/api/ai/seo-audit?auditId=${data.auditId}`);
      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setCurrentAudit(auditData.audit);
      }

      refreshBalance();
      toast.success("SEO audit completed!");
    } catch (error) {
      console.error("Error running audit:", error);
      toast.error("Failed to run SEO audit");
    } finally {
      setIsAuditing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    if (score >= 40) return "text-orange-600";
    return "text-red-600";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-green-100";
    if (score >= 60) return "bg-yellow-100";
    if (score >= 40) return "bg-orange-100";
    return "bg-red-100";
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-3 rounded-xl bg-linear-to-br from-emerald-500 to-teal-500">
              <Search className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Growth Engine
              </h1>
              <p className="text-gray-600">
                Real-time SEO audit with AI-powered recommendations
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            <span>{featureInfo.creditsPerUse} credits per audit</span>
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
                  <div className="w-12 h-12 bg-linear-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center">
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
                    <Button className="w-full bg-linear-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white">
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

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left: Input Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* URL Input */}
            <div className="glass-card-strong rounded-2xl p-6">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Website URL to Audit
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <Input
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="example.com"
                    className="pl-10 rounded-xl"
                  />
                </div>
              </div>
            </div>

            {/* Competitor URLs */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-gray-700">
                  Competitor URLs (optional)
                </label>
                <span className="text-xs text-gray-500">
                  {competitorUrls.length}/3
                </span>
              </div>
              {competitorUrls.map((url, index) => (
                <div key={index} className="flex gap-2 mb-2">
                  <Input value={url} readOnly className="rounded-xl text-sm" />
                  <button
                    onClick={() => handleRemoveCompetitor(index)}
                    className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {competitorUrls.length < 3 && (
                <div className="flex gap-2">
                  <Input
                    value={newCompetitor}
                    onChange={(e) => setNewCompetitor(e.target.value)}
                    placeholder="competitor.com"
                    className="rounded-xl text-sm"
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleAddCompetitor()
                    }
                  />
                  <button
                    onClick={handleAddCompetitor}
                    className="p-2 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-colors"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Audit Button */}
            <Button
              onClick={handleAudit}
              disabled={isAuditing || !targetUrl.trim() || !hasCredits}
              className="w-full h-14 rounded-xl bg-linear-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 text-white font-semibold text-lg shadow-lg"
            >
              {isAuditing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Search className="w-5 h-5 mr-2" />
                  Run SEO Audit ({featureInfo.creditsPerUse} credits)
                </>
              )}
            </Button>

            {/* History Toggle */}
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full py-3 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              <RefreshCw
                className={`w-4 h-4 ${showHistory ? "rotate-180" : ""} transition-transform`}
              />
              {showHistory ? "Hide History" : "Show Audit History"}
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
                    Recent Audits
                  </h3>
                  {audits.length === 0 ? (
                    <p className="text-gray-500 text-center py-4">
                      No audits yet
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {audits.slice(0, 5).map((audit) => (
                        <button
                          key={audit.id}
                          onClick={() => setCurrentAudit(audit)}
                          className="w-full p-3 rounded-xl border border-gray-200 hover:border-emerald-300 transition-all text-left"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium truncate flex-1">
                              {audit.target_url}
                            </span>
                            <span
                              className={`text-lg font-bold ${getScoreColor(audit.overall_score)}`}
                            >
                              {audit.overall_score}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Right: Results Dashboard */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 space-y-6"
          >
            {isAuditing ? (
              <div className="glass-card-strong rounded-2xl p-12 flex flex-col items-center justify-center">
                <div className="relative mb-6">
                  <div className="w-20 h-20 rounded-full border-4 border-emerald-200 border-t-emerald-500 animate-spin" />
                  <Search className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-emerald-500" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Analyzing Your Website
                </h3>
                <p className="text-gray-500">
                  Checking technical SEO, content quality, and keywords...
                </p>
              </div>
            ) : currentAudit ? (
              <>
                {/* Score Cards */}
                <div className="grid grid-cols-4 gap-4">
                  {[
                    {
                      label: "Overall",
                      score: currentAudit.overall_score,
                      icon: Target,
                    },
                    {
                      label: "Technical",
                      score: currentAudit.technical_score,
                      icon: Zap,
                    },
                    {
                      label: "Content",
                      score: currentAudit.content_score,
                      icon: FileText,
                    },
                    {
                      label: "Keywords",
                      score: currentAudit.keyword_score,
                      icon: TrendingUp,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`glass-card rounded-xl p-4 ${getScoreBg(item.score)}`}
                    >
                      <item.icon
                        className={`w-5 h-5 mb-2 ${getScoreColor(item.score)}`}
                      />
                      <p
                        className={`text-3xl font-bold ${getScoreColor(item.score)}`}
                      >
                        {item.score}
                      </p>
                      <p className="text-sm text-gray-600">{item.label}</p>
                    </div>
                  ))}
                </div>

                {/* Tab Navigation */}
                <div className="flex gap-2 border-b border-gray-200 pb-2">
                  {["overview", "technical", "content", "keywords"].map(
                    (tab) => (
                      <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                          activeTab === tab
                            ? "bg-emerald-100 text-emerald-700"
                            : "text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {tab}
                      </button>
                    )
                  )}
                </div>

                {/* Tab Content */}
                <div className="glass-card rounded-2xl p-6">
                  {activeTab === "overview" && (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        Quick Wins
                      </h3>
                      {currentAudit.competitor_analysis?.quickWins?.map(
                        (win, i) => (
                          <div
                            key={i}
                            className="p-4 bg-emerald-50 rounded-xl border border-emerald-200"
                          >
                            <div className="flex items-start gap-3">
                              <CheckCircle className="w-5 h-5 text-emerald-600 mt-0.5" />
                              <div>
                                <p className="font-medium text-gray-900">
                                  {win.action}
                                </p>
                                <div className="flex gap-2 mt-2">
                                  <span className="text-xs px-2 py-1 bg-white rounded-full">
                                    Effort: {win.effort}
                                  </span>
                                  <span className="text-xs px-2 py-1 bg-white rounded-full">
                                    Impact: {win.impact}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      ) || <p className="text-gray-500">No quick wins found</p>}
                    </div>
                  )}

                  {activeTab === "technical" && (
                    <div className="space-y-3">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        Technical Issues
                      </h3>
                      {currentAudit.technical_issues?.map((issue, i) => (
                        <div
                          key={i}
                          className={`p-4 rounded-xl border ${
                            issue.severity === "critical"
                              ? "bg-red-50 border-red-200"
                              : issue.severity === "warning"
                                ? "bg-yellow-50 border-yellow-200"
                                : "bg-blue-50 border-blue-200"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <AlertTriangle
                              className={`w-5 h-5 mt-0.5 ${
                                issue.severity === "critical"
                                  ? "text-red-600"
                                  : issue.severity === "warning"
                                    ? "text-yellow-600"
                                    : "text-blue-600"
                              }`}
                            />
                            <div>
                              <p className="font-medium text-gray-900">
                                {issue.issue}
                              </p>
                              <p className="text-sm text-gray-600 mt-1">
                                {issue.recommendation}
                              </p>
                            </div>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500">
                          No technical issues found
                        </p>
                      )}
                    </div>
                  )}

                  {activeTab === "content" && (
                    <div className="space-y-3">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        Content Recommendations
                      </h3>
                      {currentAudit.content_recommendations?.map((rec, i) => (
                        <div
                          key={i}
                          className="p-4 bg-gray-50 rounded-xl border border-gray-200"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <p className="font-medium text-gray-900">
                                {rec.recommendation}
                              </p>
                              <p className="text-sm text-gray-600 mt-1">
                                {rec.impact}
                              </p>
                            </div>
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${
                                rec.priority === "high"
                                  ? "bg-red-100 text-red-700"
                                  : rec.priority === "medium"
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-green-100 text-green-700"
                              }`}
                            >
                              {rec.priority}
                            </span>
                          </div>
                        </div>
                      )) || (
                        <p className="text-gray-500">
                          No content recommendations
                        </p>
                      )}
                    </div>
                  )}

                  {activeTab === "keywords" && (
                    <div className="space-y-3">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        Keyword Opportunities
                      </h3>
                      {currentAudit.keyword_opportunities?.map((kw, i) => (
                        <div
                          key={i}
                          className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between"
                        >
                          <div>
                            <p className="font-medium text-gray-900">
                              {kw.keyword}
                            </p>
                            <div className="flex gap-2 mt-2">
                              <span className="text-xs px-2 py-1 bg-white rounded-full">
                                Difficulty: {kw.difficulty}
                              </span>
                              <span className="text-xs px-2 py-1 bg-white rounded-full">
                                Volume: {kw.volume}
                              </span>
                            </div>
                          </div>
                          <span className="text-xs px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full">
                            {kw.relevance} relevance
                          </span>
                        </div>
                      )) || (
                        <p className="text-gray-500">
                          No keyword opportunities found
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="glass-card-strong rounded-2xl p-12 flex flex-col items-center justify-center text-gray-400">
                <Search className="w-16 h-16 mb-4" />
                <p className="text-lg font-medium">
                  Enter a URL to get started
                </p>
                <p className="text-sm">
                  Get instant SEO insights and recommendations
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
