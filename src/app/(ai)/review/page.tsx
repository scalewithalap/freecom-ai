"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  FileSearch,
  Upload,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FileText,
  TrendingUp,
  AlertCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCreditBalance } from "../CreditContext";
import { UpgradePrompt } from "@/components/credits";

interface ReviewResult {
  id: string;
  documentName: string;
  documentType: string;
  overallScore: number;
  riskLevel: "low" | "medium" | "high" | "critical";
  summary: string;
  flags: Array<{
    type: string;
    severity: string;
    description: string;
    location?: string;
  }>;
  recommendations: string[];
  timestamp: Date;
}

const DOCUMENT_TYPES = [
  { id: "contract", label: "Contract/Agreement", icon: "📄" },
  { id: "pitch_deck", label: "Pitch Deck", icon: "📊" },
  { id: "sales_page", label: "Sales Page Copy", icon: "🛒" },
  { id: "proposal", label: "Business Proposal", icon: "📋" },
  { id: "agreement", label: "Terms & Conditions", icon: "⚖️" },
  { id: "other", label: "Other Document", icon: "📝" },
];

const RISK_CONFIG = {
  low: {
    color: "text-green-600",
    bg: "bg-green-100",
    icon: CheckCircle,
    label: "Low Risk",
  },
  medium: {
    color: "text-amber-600",
    bg: "bg-amber-100",
    icon: AlertCircle,
    label: "Medium Risk",
  },
  high: {
    color: "text-orange-600",
    bg: "bg-orange-100",
    icon: AlertTriangle,
    label: "High Risk",
  },
  critical: {
    color: "text-red-600",
    bg: "bg-red-100",
    icon: XCircle,
    label: "Critical Risk",
  },
};

export default function DocumentReviewPage() {
  const router = useRouter();
  const { balance, refreshBalance } = useCreditBalance();
  const [documentType, setDocumentType] = useState("contract");
  const [documentText, setDocumentText] = useState("");
  const [documentName, setDocumentName] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [reviews, setReviews] = useState<ReviewResult[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleFile = async (file: File) => {
    setDocumentName(file.name);

    // For now, only handle text files
    if (file.type === "text/plain" || file.name.endsWith(".txt")) {
      const text = await file.text();
      setDocumentText(text);
    } else {
      // Show upload placeholder for other file types
      setDocumentText(
        `[File uploaded: ${file.name}]\n\nNote: For best results, paste your document text directly. PDF and DOCX parsing coming soon.`
      );
    }
  };

  const handleAnalyze = async () => {
    if (!documentText.trim() || isAnalyzing) return;

    setIsAnalyzing(true);

    try {
      const response = await fetch("/api/ai/review/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText,
          documentType,
          documentName: documentName || "Untitled Document",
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
            description:
              data.error || "This feature requires Pro or Elite tier.",
            action: {
              label: "Upgrade Plan",
              onClick: () => router.push("/pricing"),
            },
          });
        }
        return;
      }

      if (!response.ok) {
        toast.error("Analysis Failed", {
          description: data.error || "Something went wrong. Please try again.",
        });
        return;
      }

      if (data.analysis) {
        const newReview: ReviewResult = {
          id: Date.now().toString(),
          documentName: documentName || "Untitled Document",
          documentType,
          overallScore: data.analysis.overallScore,
          riskLevel: data.analysis.riskLevel,
          summary: data.analysis.summary,
          flags: data.analysis.flags || [],
          recommendations: data.analysis.recommendations || [],
          timestamp: new Date(),
        };
        setReviews([newReview, ...reviews]);
        await refreshBalance();
        toast.success("Document analyzed successfully!");
      }
    } catch (error) {
      console.error("Error analyzing document:", error);
      toast.error("Network Error", {
        description: "Please check your connection and try again.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const canReview =
    balance?.currentTier === "pro" || balance?.currentTier === "elite";
  const hasCredits = balance?.totalAvailable && balance.totalAvailable > 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <div className="w-12 h-12 bg-linear-to-br from-amber-500 to-orange-500 rounded-2xl flex items-center justify-center">
            <FileSearch className="w-6 h-6 text-white" />
          </div>
          Document Review
        </h1>
        <p className="mt-2 text-gray-600">
          AI-powered analysis of contracts, pitches, and business documents
        </p>
      </div>

      {/* Tier check */}
      {!canReview && (
        <UpgradePrompt
          currentTier={balance?.currentTier || "free"}
          creditsRemaining={balance?.totalAvailable || 0}
          variant="card"
          feature="Document Review"
        />
      )}

      {canReview && (
        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upload Panel */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-6">Upload Document</h2>

            {/* Document Type */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Type
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DOCUMENT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setDocumentType(type.id)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${
                      documentType === type.id
                        ? "bg-amber-100 text-amber-700 border-2 border-amber-500"
                        : "bg-gray-50 text-gray-600 border-2 border-transparent hover:bg-gray-100"
                    }`}
                  >
                    <span>{type.icon}</span>
                    <span>{type.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Drag & Drop Zone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors mb-6 ${
                dragActive
                  ? "border-amber-500 bg-amber-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
            >
              <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600 mb-2">
                Drag & drop your document here
              </p>
              <p className="text-sm text-gray-400 mb-4">or</p>
              <label className="inline-block">
                <input
                  type="file"
                  className="hidden"
                  accept=".txt,.pdf,.doc,.docx"
                  onChange={(e) =>
                    e.target.files?.[0] && handleFile(e.target.files[0])
                  }
                />
                <span className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg cursor-pointer hover:bg-gray-200 transition-colors">
                  Browse Files
                </span>
              </label>
              {documentName && (
                <p className="mt-4 text-sm text-gray-600">
                  Selected: <span className="font-medium">{documentName}</span>
                </p>
              )}
            </div>

            {/* Document Text */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Or paste document text
              </label>
              <textarea
                value={documentText}
                onChange={(e) => setDocumentText(e.target.value)}
                placeholder="Paste your contract, pitch deck text, or sales copy here..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 resize-none font-mono text-sm"
                rows={10}
              />
            </div>

            {/* Analyze Button */}
            <Button
              onClick={handleAnalyze}
              disabled={!documentText.trim() || isAnalyzing || !hasCredits}
              className="w-full bg-linear-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-xl py-3"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <FileSearch className="w-5 h-5 mr-2" />
                  Analyze Document
                  <span className="ml-2 px-2 py-0.5 bg-white/20 rounded-full text-xs">
                    1 credit
                  </span>
                </>
              )}
            </Button>
          </div>

          {/* Results Panel */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-6">Analysis Results</h2>

            {reviews.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-gray-400" />
                </div>
                <p className="text-gray-500">
                  Upload a document to see analysis results
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {reviews.map((review) => {
                  const riskConfig = RISK_CONFIG[review.riskLevel];
                  const RiskIcon = riskConfig.icon;

                  return (
                    <motion.div
                      key={review.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border border-gray-100 rounded-xl overflow-hidden"
                    >
                      {/* Header */}
                      <div className="p-4 bg-gray-50 border-b border-gray-100">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-gray-500" />
                            <div>
                              <p className="font-medium text-gray-900">
                                {review.documentName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {DOCUMENT_TYPES.find(
                                  (t) => t.id === review.documentType
                                )?.label || "Document"}
                              </p>
                            </div>
                          </div>
                          <div
                            className={`flex items-center gap-2 px-3 py-1 rounded-full ${riskConfig.bg}`}
                          >
                            <RiskIcon
                              className={`w-4 h-4 ${riskConfig.color}`}
                            />
                            <span
                              className={`text-sm font-medium ${riskConfig.color}`}
                            >
                              {riskConfig.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Score */}
                      <div className="p-4">
                        <div className="flex items-center gap-4 mb-4">
                          <div className="text-center">
                            <div className="text-3xl font-bold text-gray-900">
                              {review.overallScore}
                            </div>
                            <p className="text-xs text-gray-500">Score</p>
                          </div>
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                review.overallScore >= 70
                                  ? "bg-green-500"
                                  : review.overallScore >= 40
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                              }`}
                              style={{ width: `${review.overallScore}%` }}
                            />
                          </div>
                        </div>

                        <p className="text-gray-600 text-sm mb-4">
                          {review.summary}
                        </p>

                        {/* Flags */}
                        {review.flags.length > 0 && (
                          <div className="mb-4">
                            <p className="text-sm font-medium text-gray-700 mb-2">
                              Issues Found ({review.flags.length})
                            </p>
                            <div className="space-y-2">
                              {review.flags.slice(0, 3).map((flag, i) => (
                                <div
                                  key={i}
                                  className="flex items-start gap-2 text-sm"
                                >
                                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                                  <span className="text-gray-600">
                                    {flag.description}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Recommendations */}
                        {review.recommendations.length > 0 && (
                          <div>
                            <p className="text-sm font-medium text-gray-700 mb-2">
                              Recommendations
                            </p>
                            <div className="space-y-2">
                              {review.recommendations
                                .slice(0, 3)
                                .map((rec, i) => (
                                  <div
                                    key={i}
                                    className="flex items-start gap-2 text-sm"
                                  >
                                    <TrendingUp className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                                    <span className="text-gray-600">{rec}</span>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
