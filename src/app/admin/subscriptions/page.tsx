"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Loader2,
  Edit2,
  Check,
  X,
  CreditCard,
  Zap,
  Crown,
  Trash2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import { PremiumTooltip } from "@/components/ui/tooltip";

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  currency: string;
  billing_interval: "month" | "year";
  tier_slug: string;
  monthly_credits: number;
  discount_percent: number;
  store_discount_percent: number;
  has_exclusive_access: boolean;
  has_priority_support: boolean;
  has_early_access: boolean;
  has_premium_products_access: boolean;
  includes_ai_features: boolean;
  is_popular: boolean;
  is_active: boolean;
  display_order: number;
  features: string[];
  paddle_price_id: string | null;
}

const TIER_COLORS: Record<
  string,
  { bg: string; text: string; icon: React.ElementType }
> = {
  starter: { bg: "bg-blue-50", text: "text-blue-700", icon: Zap },
  pro: { bg: "bg-purple-50", text: "text-purple-600", icon: Sparkles },
  elite: { bg: "bg-amber-50", text: "text-amber-700", icon: Crown },
};

interface AIFeature {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  credits_per_use: number;
  min_tier: string;
  is_active: boolean;
}

export default function SubscriptionPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [aiFeatures, setAiFeatures] = useState<AIFeature[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Scroll lock when modal is open
  useEffect(() => {
    if (editingPlan || showCreateModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [editingPlan, showCreateModal]);

  // Fetch AI features (using public endpoint)
  const fetchAiFeatures = useCallback(async () => {
    try {
      const response = await fetch("/api/ai/features");
      if (response.ok) {
        const data = await response.json();
        setAiFeatures(data.features || []);
      }
    } catch (error) {
      console.error("Error fetching AI features:", error);
    }
  }, []);

  const fetchPlans = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/subscriptions/plans");
      if (response.ok) {
        const data = await response.json();
        setPlans(data.plans || []);
      }
    } catch (error) {
      console.error("Error fetching plans:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
    fetchAiFeatures();
  }, [fetchPlans, fetchAiFeatures]);

  const handleSavePlan = async (plan: Partial<SubscriptionPlan>) => {
    try {
      const method = plan.id ? "PUT" : "POST";
      const response = await fetch("/api/admin/subscriptions/plans", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      });

      if (response.ok) {
        await fetchPlans();
        setEditingPlan(null);
        setShowCreateModal(false);
      }
    } catch (error) {
      console.error("Error saving plan:", error);
    }
  };

  const handleDeletePlan = async (planId: string) => {
    if (!confirm("Are you sure you want to delete this plan?")) return;

    try {
      const response = await fetch(
        `/api/admin/subscriptions/plans?id=${planId}`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        await fetchPlans();
      }
    } catch (error) {
      console.error("Error deleting plan:", error);
    }
  };

  const handleToggleActive = async (plan: SubscriptionPlan) => {
    await handleSavePlan({ ...plan, is_active: !plan.is_active });
  };

  // Group plans by tier
  const plansByTier = plans.reduce(
    (acc, plan) => {
      const tier = plan.tier_slug || "other";
      if (!acc[tier]) acc[tier] = [];
      acc[tier].push(plan);
      return acc;
    },
    {} as Record<string, SubscriptionPlan[]>
  );

  // Stats
  const totalPlans = plans.length;
  const activePlans = plans.filter((p) => p.is_active).length;
  const totalCredits = plans.reduce(
    (sum, p) => sum + (p.monthly_credits || 0),
    0
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8 transition-all duration-300">
        <AdminHeader
          title="Subscription Plans"
          subtitle="Manage AI subscription tiers, credits, and benefits"
          showSearch={false}
        />

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <CreditCard className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Plans</p>
                <p className="text-2xl font-bold text-gray-900">{totalPlans}</p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Check className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Plans</p>
                <p className="text-2xl font-bold text-gray-900">
                  {activePlans}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Credits/mo</p>
                <p className="text-2xl font-bold text-gray-900">
                  {totalCredits.toLocaleString()}
                </p>
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Plans by Tier */}
        {["starter", "pro", "elite"].map((tier) => {
          const tierPlans = plansByTier[tier] || [];
          const tierConfig = TIER_COLORS[tier] || TIER_COLORS.starter;
          const TierIcon = tierConfig.icon;

          return (
            <div key={tier} className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={`w-10 h-10 ${tierConfig.bg} rounded-xl flex items-center justify-center`}
                >
                  <TierIcon className={`w-5 h-5 ${tierConfig.text}`} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900 capitalize">
                    {tier} Tier
                  </h2>
                  <p className="text-sm text-gray-500">
                    {tierPlans.length} plan{tierPlans.length !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {tierPlans.map((plan) => (
                  <AdminCard key={plan.id}>
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-gray-900">
                            {plan.name}
                          </h3>
                          {plan.is_popular && (
                            <span className="px-2 py-0.5 bg-zh-primary text-white text-xs font-medium rounded-full">
                              Popular
                            </span>
                          )}
                          {!plan.is_active && (
                            <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-xs font-medium rounded-full">
                              Inactive
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {plan.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <PremiumTooltip description="Edit plan">
                          <button
                            onClick={() => setEditingPlan(plan)}
                            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </PremiumTooltip>
                        <PremiumTooltip
                          description={
                            plan.is_active ? "Deactivate" : "Activate"
                          }
                        >
                          <button
                            onClick={() => handleToggleActive(plan)}
                            className={`p-2 rounded-lg transition-colors ${
                              plan.is_active
                                ? "text-green-600 hover:bg-green-50"
                                : "text-gray-400 hover:bg-gray-100"
                            }`}
                          >
                            {plan.is_active ? (
                              <Check className="w-4 h-4" />
                            ) : (
                              <X className="w-4 h-4" />
                            )}
                          </button>
                        </PremiumTooltip>
                        <PremiumTooltip description="Delete plan">
                          <button
                            onClick={() => handleDeletePlan(plan.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </PremiumTooltip>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500 mb-1">Price</p>
                        <p className="font-bold text-gray-900">
                          ${plan.price}/
                          {plan.billing_interval === "year" ? "yr" : "mo"}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500 mb-1">Credits/mo</p>
                        <p className="font-bold text-gray-900">
                          {plan.monthly_credits}
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500 mb-1">
                          Store Discount
                        </p>
                        <p className="font-bold text-gray-900">
                          {plan.store_discount_percent}%
                        </p>
                      </div>
                      <div className="bg-gray-50 rounded-xl p-3">
                        <p className="text-xs text-gray-500 mb-1">
                          Priority Support
                        </p>
                        <p className="font-bold text-gray-900">
                          {plan.has_priority_support ? "Yes" : "No"}
                        </p>
                      </div>
                    </div>

                    {plan.paddle_price_id ? (
                      <p className="text-xs text-green-600 bg-green-50 px-3 py-1.5 rounded-lg">
                        ✓ Paddle: {plan.paddle_price_id}
                      </p>
                    ) : (
                      <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
                        ⚠ No Paddle Price ID configured
                      </p>
                    )}
                  </AdminCard>
                ))}
              </div>
            </div>
          );
        })}

        {/* Create Plan Button */}
        <div className="fixed bottom-8 right-8">
          <Button
            onClick={() => setShowCreateModal(true)}
            className="bg-zh-primary hover:bg-[#A00000] text-white rounded-xl shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Plan
          </Button>
        </div>

        {/* Edit Modal */}
        {(editingPlan || showCreateModal) && (
          <PlanEditModal
            plan={editingPlan}
            aiFeatures={aiFeatures}
            onSave={handleSavePlan}
            onClose={() => {
              setEditingPlan(null);
              setShowCreateModal(false);
            }}
          />
        )}
      </main>
    </div>
  );
}

// Plan Edit Modal Component
function PlanEditModal({
  plan,
  aiFeatures,
  onSave,
  onClose,
}: {
  plan: SubscriptionPlan | null;
  aiFeatures: AIFeature[];
  onSave: (plan: Partial<SubscriptionPlan>) => void;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState<Partial<SubscriptionPlan>>(
    plan || {
      name: "",
      slug: "",
      description: "",
      price: 0,
      currency: "USD",
      billing_interval: "month",
      tier_slug: "starter",
      monthly_credits: 100,
      discount_percent: 0,
      store_discount_percent: 10,
      has_exclusive_access: true,
      has_priority_support: false,
      has_early_access: false,
      has_premium_products_access: false,
      includes_ai_features: true,
      is_popular: false,
      is_active: true,
      display_order: 0,
      features: [],
      paddle_price_id: "",
    }
  );

  // Extract AI feature keys from existing features array
  const getInitialSelectedFeatures = () => {
    const features = plan?.features || [];
    const featureKeys: string[] = [];
    aiFeatures.forEach((af) => {
      if (features.some((f) => f.includes(af.name))) {
        featureKeys.push(af.feature_key);
      }
    });
    return featureKeys;
  };

  const [selectedAiFeatures, setSelectedAiFeatures] = useState<string[]>(
    getInitialSelectedFeatures
  );
  const [isSaving, setIsSaving] = useState(false);

  // Toggle AI feature selection
  const toggleAiFeature = (featureKey: string) => {
    setSelectedAiFeatures((prev) =>
      prev.includes(featureKey)
        ? prev.filter((k) => k !== featureKey)
        : [...prev, featureKey]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    // Build features array from selected AI features + plan benefits
    const features: string[] = [];

    // Add credits feature
    if (formData.monthly_credits && formData.monthly_credits > 0) {
      features.push(`${formData.monthly_credits} AI credits/month`);
    }

    // Add selected AI features by name
    selectedAiFeatures.forEach((key) => {
      const feature = aiFeatures.find((f) => f.feature_key === key);
      if (feature) {
        features.push(feature.name);
      }
    });

    // Add store discount
    if (
      formData.store_discount_percent &&
      formData.store_discount_percent > 0
    ) {
      features.push(`${formData.store_discount_percent}% store discount`);
    }

    await onSave({
      ...formData,
      features,
    });

    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {plan ? "Edit Plan" : "Create Plan"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                type="text"
                value={formData.name || ""}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Slug
              </label>
              <input
                type="text"
                value={formData.slug || ""}
                onChange={(e) =>
                  setFormData({ ...formData, slug: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description || ""}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              rows={2}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tier
              </label>
              <select
                value={formData.tier_slug || "starter"}
                onChange={(e) =>
                  setFormData({ ...formData, tier_slug: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              >
                <option value="starter">Starter</option>
                <option value="pro">Pro</option>
                <option value="elite">Elite</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.price || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    price: parseFloat(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Billing
              </label>
              <select
                value={formData.billing_interval || "month"}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    billing_interval: e.target.value as "month" | "year",
                  })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              >
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Monthly Credits
              </label>
              <input
                type="number"
                value={formData.monthly_credits || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    monthly_credits: parseInt(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Store Discount %
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.store_discount_percent || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    store_discount_percent: parseFloat(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Paddle Price ID
            </label>
            <input
              type="text"
              value={formData.paddle_price_id || ""}
              onChange={(e) =>
                setFormData({ ...formData, paddle_price_id: e.target.value })
              }
              placeholder="pri_xxx"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
            />
          </div>

          {/* AI Features Checkboxes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Included AI Features
            </label>
            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
              {aiFeatures.length === 0 ? (
                <p className="text-sm text-gray-500 italic">
                  No AI features configured. Add features in AI Features &
                  Credits.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {aiFeatures
                    .filter((f) => f.is_active)
                    .map((feature) => (
                      <label
                        key={feature.id}
                        className="flex items-start gap-3 p-3 bg-white rounded-lg border border-gray-100 cursor-pointer hover:border-zh-primary/30 transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedAiFeatures.includes(
                            feature.feature_key
                          )}
                          onChange={() => toggleAiFeature(feature.feature_key)}
                          className="w-4 h-4 mt-0.5 text-zh-primary rounded focus:ring-zh-primary"
                        />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {feature.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {feature.credits_per_use} credit
                            {feature.credits_per_use !== 1 ? "s" : ""}/use
                          </p>
                        </div>
                      </label>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.has_exclusive_access || false}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    has_exclusive_access: e.target.checked,
                  })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">AI Tools Access</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.has_priority_support || false}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    has_priority_support: e.target.checked,
                  })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">Priority Support</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.has_early_access || false}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    has_early_access: e.target.checked,
                  })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">Early Access</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.has_premium_products_access || false}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    has_premium_products_access: e.target.checked,
                  })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">
                Premium Products Access
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_popular || false}
                onChange={(e) =>
                  setFormData({ ...formData, is_popular: e.target.checked })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">Mark as Popular</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active || false}
                onChange={(e) =>
                  setFormData({ ...formData, is_active: e.target.checked })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">Active</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-zh-primary hover:bg-[#A00000] text-white"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Plan"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
