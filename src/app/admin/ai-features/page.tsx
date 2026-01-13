"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  Save,
  Loader2,
  Zap,
  Crown,
  Star,
  Users,
  ToggleLeft,
  ToggleRight,
  Settings,
  CreditCard,
  Activity,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";

interface FeatureConfig {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  credits_per_use: number;
  min_tier: string;
  is_active: boolean;
  updated_at: string;
  icon_key: string | null;
  href: string | null;
  display_order: number;
}

const TIER_CONFIG: Record<
  string,
  { label: string; icon: typeof Zap; color: string; bgColor: string }
> = {
  free: {
    label: "Free",
    icon: Users,
    color: "text-gray-600",
    bgColor: "bg-gray-100",
  },
  starter: {
    label: "Starter",
    icon: Zap,
    color: "text-blue-600",
    bgColor: "bg-blue-100",
  },
  pro: {
    label: "Pro",
    icon: Crown,
    color: "text-purple-600",
    bgColor: "bg-purple-100",
  },
  elite: {
    label: "Elite",
    icon: Star,
    color: "text-amber-600",
    bgColor: "bg-amber-100",
  },
};

const TIERS = ["free", "starter", "pro", "elite"];

export default function AIFeaturesPage() {
  const [features, setFeatures] = useState<FeatureConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, Partial<FeatureConfig>>>(
    {}
  );

  const fetchFeatures = useCallback(async () => {
    try {
      // Use admin API to fetch ALL features (including inactive ones)
      const res = await fetch("/api/admin/ai/features");
      if (res.ok) {
        const data = await res.json();
        setFeatures(data.features || []);
      } else {
        toast.error("Failed to load AI features");
      }
    } catch (error) {
      console.error("Error fetching features:", error);
      toast.error("Failed to load AI features");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeatures();
  }, [fetchFeatures]);

  const hasChanges = (featureId: string) => {
    return Object.keys(edits[featureId] || {}).length > 0;
  };

  const updateEdit = (
    featureId: string,
    field: keyof FeatureConfig,
    value: unknown
  ) => {
    setEdits((prev) => ({
      ...prev,
      [featureId]: {
        ...prev[featureId],
        [field]: value,
      },
    }));
  };

  const getEditedValue = <K extends keyof FeatureConfig>(
    feature: FeatureConfig,
    field: K
  ): FeatureConfig[K] => {
    return (edits[feature.id]?.[field] as FeatureConfig[K]) ?? feature[field];
  };

  const handleSave = async (feature: FeatureConfig) => {
    if (!hasChanges(feature.id)) return;

    setSaving(feature.id);
    try {
      const res = await fetch("/api/admin/ai/features", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: feature.id,
          ...edits[feature.id],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setFeatures((prev) =>
          prev.map((f) => (f.id === feature.id ? data.feature : f))
        );
        setEdits((prev) => {
          const next = { ...prev };
          delete next[feature.id];
          return next;
        });
        toast.success(`${feature.name} updated`);
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to update");
      }
    } catch (error) {
      console.error("Error saving:", error);
      toast.error("Failed to save changes");
    } finally {
      setSaving(null);
    }
  };

  const toggleActive = async (feature: FeatureConfig) => {
    const newValue = !getEditedValue(feature, "is_active");
    updateEdit(feature.id, "is_active", newValue);
    // Auto-save toggle changes
    setSaving(feature.id);
    try {
      const res = await fetch("/api/admin/ai/features", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: feature.id,
          is_active: newValue,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setFeatures((prev) =>
          prev.map((f) => (f.id === feature.id ? data.feature : f))
        );
        setEdits((prev) => {
          const next = { ...prev };
          delete next[feature.id];
          return next;
        });
        toast.success(`${feature.name} ${newValue ? "enabled" : "disabled"}`);
      } else {
        toast.error("Failed to toggle feature");
      }
    } catch (error) {
      console.error("Toggle error:", error);
    } finally {
      setSaving(null);
    }
  };

  // Stats
  const totalFeatures = features.length;
  const activeFeatures = features.filter((f) => f.is_active).length;
  const totalCredits = features.reduce((sum, f) => sum + f.credits_per_use, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-us-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8 transition-all duration-300">
        <AdminHeader
          title="AI Features & Credits"
          subtitle="Configure credit costs and access tiers for each AI feature"
          showSearch={false}
        />

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Features</p>
                <p className="text-2xl font-bold text-gray-900">
                  {totalFeatures}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Activity className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Features</p>
                <p className="text-2xl font-bold text-gray-900">
                  {activeFeatures}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Avg Credits/Feature</p>
                <p className="text-2xl font-bold text-gray-900">
                  {totalFeatures > 0
                    ? (totalCredits / totalFeatures).toFixed(1)
                    : 0}
                </p>
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Features Table */}
        {features.length === 0 ? (
          <AdminCard>
            <div className="text-center py-12">
              <Sparkles className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">
                No AI features configured. Run the database migration first.
              </p>
              <code className="text-sm bg-gray-100 px-3 py-1 rounded">
                supabase/migrations/ai_feature_config.sql
              </code>
            </div>
          </AdminCard>
        ) : (
          <AdminCard>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-4 py-4 text-sm font-semibold text-gray-900">
                      Feature
                    </th>
                    <th className="text-center px-4 py-4 text-sm font-semibold text-gray-900">
                      Credits/Use
                    </th>
                    <th className="text-center px-4 py-4 text-sm font-semibold text-gray-900">
                      Min Tier
                    </th>
                    <th className="text-center px-4 py-4 text-sm font-semibold text-gray-900">
                      Status
                    </th>
                    <th className="text-right px-4 py-4 text-sm font-semibold text-gray-900">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {features.map((feature) => {
                    const tierConfig =
                      TIER_CONFIG[getEditedValue(feature, "min_tier")] ||
                      TIER_CONFIG.starter;
                    const TierIcon = tierConfig.icon;
                    const isActive = getEditedValue(feature, "is_active");

                    return (
                      <tr
                        key={feature.id}
                        className={`transition-colors ${
                          !isActive
                            ? "bg-gray-50 opacity-60"
                            : "hover:bg-gray-50/50"
                        }`}
                      >
                        <td className="px-4 py-4">
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-10 h-10 ${tierConfig.bgColor} rounded-xl flex items-center justify-center shrink-0 mt-1`}
                            >
                              <TierIcon
                                className={`w-5 h-5 ${tierConfig.color}`}
                              />
                            </div>
                            <div className="flex-1 space-y-2">
                              <Input
                                type="text"
                                value={getEditedValue(feature, "name")}
                                onChange={(e) =>
                                  updateEdit(feature.id, "name", e.target.value)
                                }
                                className="font-medium text-gray-900 border-gray-200 focus:ring-us-primary max-w-[220px]"
                                placeholder="Feature name"
                              />
                              <Input
                                type="text"
                                value={
                                  getEditedValue(feature, "description") || ""
                                }
                                onChange={(e) =>
                                  updateEdit(
                                    feature.id,
                                    "description",
                                    e.target.value
                                  )
                                }
                                className="text-sm text-gray-600 border-gray-200 focus:ring-us-primary max-w-[280px]"
                                placeholder="Short description..."
                              />
                              <div className="flex items-center gap-2 mt-1">
                                <Input
                                  type="text"
                                  value={
                                    getEditedValue(feature, "icon_key") || ""
                                  }
                                  onChange={(e) =>
                                    updateEdit(
                                      feature.id,
                                      "icon_key",
                                      e.target.value
                                    )
                                  }
                                  className="text-xs text-gray-500 border-gray-200 focus:ring-us-primary w-24"
                                  placeholder="icon_key"
                                />
                                <span className="text-xs text-gray-400">
                                  {feature.feature_key}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-center">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              value={getEditedValue(feature, "credits_per_use")}
                              onChange={(e) =>
                                updateEdit(
                                  feature.id,
                                  "credits_per_use",
                                  parseInt(e.target.value) || 0
                                )
                              }
                              className="w-20 text-center border-gray-200 focus:ring-us-primary/20 focus:border-us-primary"
                            />
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-center">
                            <select
                              value={getEditedValue(feature, "min_tier")}
                              onChange={(e) =>
                                updateEdit(
                                  feature.id,
                                  "min_tier",
                                  e.target.value
                                )
                              }
                              className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
                            >
                              {TIERS.map((tier) => (
                                <option key={tier} value={tier}>
                                  {TIER_CONFIG[tier].label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-center">
                            <button
                              onClick={() => toggleActive(feature)}
                              disabled={saving === feature.id}
                              className="flex items-center gap-2 transition-colors"
                            >
                              {isActive ? (
                                <>
                                  <ToggleRight className="w-8 h-8 text-green-500" />
                                  <span className="text-sm text-green-600 font-medium">
                                    Active
                                  </span>
                                </>
                              ) : (
                                <>
                                  <ToggleLeft className="w-8 h-8 text-gray-400" />
                                  <span className="text-sm text-gray-500">
                                    Disabled
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end">
                            <Button
                              onClick={() => handleSave(feature)}
                              disabled={
                                !hasChanges(feature.id) || saving === feature.id
                              }
                              size="sm"
                              className="bg-us-primary hover:bg-[#A00000] text-white"
                            >
                              {saving === feature.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <>
                                  <Save className="w-4 h-4 mr-1" />
                                  Save
                                </>
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </AdminCard>
        )}

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
              <Settings className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-900 mb-2">
                How Credits Work?
              </h3>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>
                  • <strong>Credits/Use</strong>: How many credits are deducted
                  per AI generation
                </li>
                <li>
                  • <strong>Min Tier</strong>: Minimum subscription tier
                  required to access this feature
                </li>
                <li>
                  • <strong>Status</strong>: Disabled features won&apos;t be
                  accessible to users
                </li>
                <li>• Changes take effect immediately for new generations</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
