"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  History,
  ChevronDown,
  ChevronUp,
  Star,
  ArrowUp,
  FileText,
  Clock,
  Download,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ProductVersion {
  id: string;
  version_number: string;
  version_label: string | null;
  changelog: string | null;
  is_current: boolean;
  is_major_update: boolean;
  released_at: string;
  file_size_bytes: number | null;
}

interface VersionHistoryProps {
  productId: string;
  showUpdateBanner?: boolean;
}

export function VersionHistory({
  productId,
  showUpdateBanner = true,
}: VersionHistoryProps) {
  const [versions, setVersions] = useState<ProductVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [hasUpdate, setHasUpdate] = useState(false);
  const [customerVersion, setCustomerVersion] = useState<string | null>(null);
  const [currentVersion, setCurrentVersion] = useState<ProductVersion | null>(
    null
  );

  useEffect(() => {
    fetchVersions();
  }, [productId]);

  const fetchVersions = async () => {
    try {
      const res = await fetch(`/api/products/${productId}/versions`);
      if (res.ok) {
        const data = await res.json();
        setVersions(data.versions || []);
        setHasUpdate(data.hasUpdate);
        setCustomerVersion(data.customerVersion);
        setCurrentVersion(data.currentVersion);
      }
    } catch (error) {
      console.error("Error fetching versions:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return null;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (loading) {
    return (
      <div className="glass-card p-6 rounded-xl">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200/60 rounded w-32 mb-4"></div>
          <div className="h-4 bg-gray-200/60 rounded w-48"></div>
        </div>
      </div>
    );
  }

  if (versions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      {/* Update Available Banner */}
      {showUpdateBanner && hasUpdate && currentVersion && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-linear-to-r from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500 flex items-center justify-center shrink-0">
              <ArrowUp className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-green-800 flex items-center gap-2">
                Update Available!
                <Badge className="bg-green-500 text-white border-0 text-xs">
                  v{currentVersion.version_number}
                </Badge>
              </h4>
              <p className="text-sm text-green-700 mt-1">
                {customerVersion
                  ? `You have v${customerVersion}. Download the latest version to get new features and improvements.`
                  : "A new version is available for download."}
              </p>
              {currentVersion.changelog && (
                <p className="text-xs text-green-600 mt-2 line-clamp-2">
                  {currentVersion.changelog}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Version History Card */}
      <div className="glass-card rounded-xl overflow-hidden">
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-600/10 flex items-center justify-center">
              <History className="w-5 h-5 text-purple-600" />
            </div>
            <div className="text-left">
              <h3 className="font-bold text-us-headline">Version History</h3>
              <p className="text-sm text-gray-500">
                {versions.length} version{versions.length !== 1 ? "s" : ""} •
                Current: v
                {currentVersion?.version_number || versions[0]?.version_number}
              </p>
            </div>
          </div>
          {expanded ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>

        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="px-6 pb-6 space-y-4">
                {versions.map((version, index) => (
                  <div
                    key={version.id}
                    className={`relative pl-8 pb-4 ${
                      index !== versions.length - 1
                        ? "border-l-2 border-gray-200"
                        : ""
                    }`}
                  >
                    {/* Timeline dot */}
                    <div
                      className={`absolute left-0 -translate-x-1/2 w-4 h-4 rounded-full border-2 ${
                        version.is_current
                          ? "bg-purple-600 border-purple-600"
                          : version.is_major_update
                            ? "bg-us-primary border-us-primary"
                            : "bg-white border-gray-300"
                      }`}
                    />

                    <div className="ml-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-us-headline">
                          v{version.version_number}
                        </span>
                        {version.version_label && (
                          <span className="text-sm text-gray-500">
                            — {version.version_label}
                          </span>
                        )}
                        {version.is_current && (
                          <Badge className="bg-purple-600 text-white border-0 text-xs">
                            Current
                          </Badge>
                        )}
                        {version.is_major_update && !version.is_current && (
                          <Badge className="bg-us-primary text-white border-0 text-xs">
                            <Star className="w-3 h-3 mr-1" />
                            Major Update
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-4 text-xs text-gray-400 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(version.released_at)}
                        </span>
                        {version.file_size_bytes && (
                          <span className="flex items-center gap-1">
                            <Download className="w-3 h-3" />
                            {formatFileSize(version.file_size_bytes)}
                          </span>
                        )}
                      </div>

                      {version.changelog && (
                        <div className="mt-3 text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-xs font-medium text-gray-500 mb-2">
                            <FileText className="w-3 h-3" />
                            Changelog
                          </div>
                          <p className="whitespace-pre-wrap">
                            {version.changelog}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
