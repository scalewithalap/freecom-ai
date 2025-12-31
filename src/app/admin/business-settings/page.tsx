"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  Save,
  DollarSign,
  Clock,
  Wallet,
  CreditCard,
  Check,
  Gift,
  Star,
  Layers,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  price: number;
  billing_interval: string;
  paddle_price_id: string | null;
  discount_percent: number;
  is_active: boolean;
  is_popular: boolean;
}

interface AffiliateSettings {
  commission_rate: number;
  cookie_duration_days: number;
  min_payout_threshold: number;
}

export default function AdminBusinessSettings() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPlans, setSavingPlans] = useState<Record<string, boolean>>({});

  // Affiliate settings
  const [affiliateSettings, setAffiliateSettings] = useState<AffiliateSettings>(
    {
      commission_rate: 10,
      cookie_duration_days: 30,
      min_payout_threshold: 50,
    }
  );

  // Subscription plans
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [planEdits, setPlanEdits] = useState<
    Record<string, Partial<SubscriptionPlan>>
  >({});

  // Review Gamification settings
  const [reviewRewardEnabled, setReviewRewardEnabled] = useState(true);
  const [reviewRewardPercent, setReviewRewardPercent] = useState(10);
  const [reviewRewardExpiryDays, setReviewRewardExpiryDays] = useState(90);
  const [savingReviewSettings, setSavingReviewSettings] = useState(false);

  // Volume Tier settings
  const [volumeTiersEnabled, setVolumeTiersEnabled] = useState(true);
  const [tier1Min, setTier1Min] = useState(3);
  const [tier1Max, setTier1Max] = useState(4);
  const [tier1Discount, setTier1Discount] = useState(5);
  const [tier1Label, setTier1Label] = useState("Starter Pack");
  const [tier2Min, setTier2Min] = useState(5);
  const [tier2Max, setTier2Max] = useState(7);
  const [tier2Discount, setTier2Discount] = useState(10);
  const [tier2Label, setTier2Label] = useState("Power Pack");
  const [tier3Min, setTier3Min] = useState(8);
  const [tier3Discount, setTier3Discount] = useState(15);
  const [tier3Label, setTier3Label] = useState("Ultimate Pack");
  const [savingVolumeTiers, setSavingVolumeTiers] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();

        if (!authData.isAdmin) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);

        // Load all site settings (affiliate, review gamification, volume tiers)
        const settingsRes = await fetch("/api/admin/site-settings");
        if (settingsRes.ok) {
          const data = await settingsRes.json();
          setAffiliateSettings(data.affiliate);

          // Load Review Gamification settings from data.settings
          const settings = data.settings || {};
          if (settings.review_reward_enabled !== undefined) {
            setReviewRewardEnabled(
              settings.review_reward_enabled?.value ?? true
            );
          }
          if (settings.review_reward_percent !== undefined) {
            setReviewRewardPercent(settings.review_reward_percent?.value ?? 10);
          }
          if (settings.review_reward_expiry_days !== undefined) {
            setReviewRewardExpiryDays(
              settings.review_reward_expiry_days?.value ?? 90
            );
          }

          // Load Volume Tier settings from data.settings
          if (settings.volume_tiers_enabled !== undefined) {
            setVolumeTiersEnabled(settings.volume_tiers_enabled?.value ?? true);
          }
          if (settings.volume_tier_1_min !== undefined) {
            setTier1Min(settings.volume_tier_1_min?.value ?? 3);
          }
          if (settings.volume_tier_1_max !== undefined) {
            setTier1Max(settings.volume_tier_1_max?.value ?? 4);
          }
          if (settings.volume_tier_1_discount !== undefined) {
            setTier1Discount(settings.volume_tier_1_discount?.value ?? 5);
          }
          if (settings.volume_tier_2_min !== undefined) {
            setTier2Min(settings.volume_tier_2_min?.value ?? 5);
          }
          if (settings.volume_tier_2_max !== undefined) {
            setTier2Max(settings.volume_tier_2_max?.value ?? 7);
          }
          if (settings.volume_tier_2_discount !== undefined) {
            setTier2Discount(settings.volume_tier_2_discount?.value ?? 10);
          }
          if (settings.volume_tier_3_min !== undefined) {
            setTier3Min(settings.volume_tier_3_min?.value ?? 8);
          }
          if (settings.volume_tier_3_discount !== undefined) {
            setTier3Discount(settings.volume_tier_3_discount?.value ?? 15);
          }
          // Load tier labels
          if (settings.volume_tier_1_label !== undefined) {
            setTier1Label(
              settings.volume_tier_1_label?.value ?? "Starter Pack"
            );
          }
          if (settings.volume_tier_2_label !== undefined) {
            setTier2Label(settings.volume_tier_2_label?.value ?? "Power Pack");
          }
          if (settings.volume_tier_3_label !== undefined) {
            setTier3Label(
              settings.volume_tier_3_label?.value ?? "Ultimate Pack"
            );
          }
        }

        // Load subscription plans
        const plansRes = await fetch("/api/admin/subscription-plans");
        if (plansRes.ok) {
          const data = await plansRes.json();
          setPlans(data.plans || []);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  const handleSaveAffiliateSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            affiliate_commission_rate: affiliateSettings.commission_rate,
            affiliate_cookie_duration_days:
              affiliateSettings.cookie_duration_days,
            affiliate_min_payout_threshold:
              affiliateSettings.min_payout_threshold,
          },
        }),
      });

      if (res.ok) {
        toast.success("Affiliate settings saved!");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to save settings");
    }
    setSaving(false);
  };

  const handleSavePlan = async (plan: SubscriptionPlan) => {
    const edits = planEdits[plan.id];
    if (!edits || Object.keys(edits).length === 0) return;

    setSavingPlans((prev) => ({ ...prev, [plan.id]: true }));
    try {
      const res = await fetch("/api/admin/subscription-plans", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: plan.id, ...edits }),
      });

      if (res.ok) {
        const data = await res.json();
        setPlans((prev) => prev.map((p) => (p.id === plan.id ? data.plan : p)));
        setPlanEdits((prev) => {
          const next = { ...prev };
          delete next[plan.id];
          return next;
        });
        toast.success(`${plan.name} updated!`);
      } else {
        toast.error("Failed to update plan");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to update plan");
    }
    setSavingPlans((prev) => ({ ...prev, [plan.id]: false }));
  };

  const updatePlanEdit = (planId: string, field: string, value: unknown) => {
    setPlanEdits((prev) => ({
      ...prev,
      [planId]: { ...(prev[planId] || {}), [field]: value },
    }));
  };

  // Save Review Gamification settings
  const handleSaveReviewSettings = async () => {
    setSavingReviewSettings(true);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            review_reward_enabled: reviewRewardEnabled,
            review_reward_percent: reviewRewardPercent,
            review_reward_expiry_days: reviewRewardExpiryDays,
          },
        }),
      });

      if (res.ok) {
        toast.success("Review Gamification settings saved!");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to save settings");
    }
    setSavingReviewSettings(false);
  };

  // Save Volume Tier settings
  const handleSaveVolumeTiers = async () => {
    setSavingVolumeTiers(true);
    try {
      const res = await fetch("/api/admin/site-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            volume_tiers_enabled: volumeTiersEnabled,
            volume_tier_1_min: tier1Min,
            volume_tier_1_max: tier1Max,
            volume_tier_1_discount: tier1Discount,
            volume_tier_1_label: tier1Label,
            volume_tier_2_min: tier2Min,
            volume_tier_2_max: tier2Max,
            volume_tier_2_discount: tier2Discount,
            volume_tier_2_label: tier2Label,
            volume_tier_3_min: tier3Min,
            volume_tier_3_discount: tier3Discount,
            volume_tier_3_label: tier3Label,
          },
        }),
      });

      if (res.ok) {
        toast.success("Volume Tier settings saved!");
      } else {
        toast.error("Failed to save settings");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to save settings");
    }
    setSavingVolumeTiers(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-gray-100">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8">
        <AdminHeader
          title="Business Settings"
          subtitle="Configure affiliate program and subscription settings"
        />

        <div className="space-y-6">
          {/* Affiliate Program Settings */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-green-500/10 to-emerald-500/10 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-xl">
                  Affiliate Program
                </h2>
                <p className="text-gray-500 text-sm">
                  Configure commission rates and payout settings
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {/* Commission Rate */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <DollarSign className="w-4 h-4 text-green-600" />
                  <Label className="font-medium">Commission Rate (%)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={affiliateSettings.commission_rate}
                    onChange={(e) =>
                      setAffiliateSettings((prev) => ({
                        ...prev,
                        commission_rate: parseFloat(e.target.value) || 0,
                      }))
                    }
                    min={0}
                    max={100}
                    step={0.5}
                    className="w-24"
                  />
                  <span className="text-gray-500">%</span>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Percentage affiliates earn per sale
                </p>
              </div>

              {/* Cookie Duration */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-blue-600" />
                  <Label className="font-medium">Cookie Duration (Days)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={affiliateSettings.cookie_duration_days}
                    onChange={(e) =>
                      setAffiliateSettings((prev) => ({
                        ...prev,
                        cookie_duration_days: parseInt(e.target.value) || 0,
                      }))
                    }
                    min={1}
                    max={365}
                    className="w-24"
                  />
                  <span className="text-gray-500">days</span>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  How long referral tracking lasts
                </p>
              </div>

              {/* Min Payout */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 mb-3">
                  <Wallet className="w-4 h-4 text-purple-600" />
                  <Label className="font-medium">Min Payout ($)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">$</span>
                  <Input
                    type="number"
                    value={affiliateSettings.min_payout_threshold}
                    onChange={(e) =>
                      setAffiliateSettings((prev) => ({
                        ...prev,
                        min_payout_threshold: parseFloat(e.target.value) || 0,
                      }))
                    }
                    min={0}
                    step={5}
                    className="w-24"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Minimum balance required to request payout
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                onClick={handleSaveAffiliateSettings}
                disabled={saving}
                className="bg-[#CB0000] hover:bg-[#6900FF]"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Affiliate Settings
              </Button>
            </div>
          </div>

          {/* Subscription Plans */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-purple-500/10 to-pink-500/10 rounded-lg flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-xl">
                  Subscription Plans
                </h2>
                <p className="text-gray-500 text-sm">
                  Configure Paddle price IDs and plan settings
                </p>
              </div>
            </div>

            {plans.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <p>No subscription plans found.</p>
                <p className="text-sm mt-2">
                  Run the subscription schema SQL to create default plans.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {plans.map((plan) => {
                  const edits = planEdits[plan.id] || {};
                  const hasChanges = Object.keys(edits).length > 0;

                  return (
                    <div
                      key={plan.id}
                      className={`p-4 rounded-lg border-2 transition-colors ${
                        hasChanges
                          ? "border-[#CB0000] bg-red-50/30"
                          : "border-gray-100 bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-bold text-lg">{plan.name}</h3>
                          <p className="text-sm text-gray-500">
                            ${plan.price}/{plan.billing_interval} • Slug:{" "}
                            {plan.slug}
                          </p>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={edits.is_active ?? plan.is_active}
                              onCheckedChange={(v) =>
                                updatePlanEdit(plan.id, "is_active", v)
                              }
                            />
                            <span className="text-sm text-gray-600">
                              Active
                            </span>
                          </div>
                          <Button
                            onClick={() => handleSavePlan(plan)}
                            disabled={!hasChanges || savingPlans[plan.id]}
                            size="sm"
                            className={
                              hasChanges
                                ? "bg-[#CB0000] hover:bg-[#6900FF]"
                                : ""
                            }
                          >
                            {savingPlans[plan.id] ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="grid md:grid-cols-3 gap-4">
                        <div>
                          <Label className="text-xs text-gray-500">
                            Paddle Price ID
                          </Label>
                          <Input
                            value={
                              edits.paddle_price_id ??
                              plan.paddle_price_id ??
                              ""
                            }
                            onChange={(e) =>
                              updatePlanEdit(
                                plan.id,
                                "paddle_price_id",
                                e.target.value
                              )
                            }
                            placeholder="pri_xxxxxxxx"
                            className="mt-1"
                          />
                          <p className="text-xs text-gray-400 mt-1">
                            Required for checkout to work
                          </p>
                        </div>

                        <div>
                          <Label className="text-xs text-gray-500">
                            Price ($)
                          </Label>
                          <Input
                            type="number"
                            value={edits.price ?? plan.price}
                            onChange={(e) =>
                              updatePlanEdit(
                                plan.id,
                                "price",
                                parseFloat(e.target.value)
                              )
                            }
                            step={0.01}
                            min={0}
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label className="text-xs text-gray-500">
                            Discount (%)
                          </Label>
                          <Input
                            type="number"
                            value={
                              edits.discount_percent ?? plan.discount_percent
                            }
                            onChange={(e) =>
                              updatePlanEdit(
                                plan.id,
                                "discount_percent",
                                parseFloat(e.target.value)
                              )
                            }
                            step={0.5}
                            min={0}
                            max={100}
                            className="mt-1"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
              <p className="text-sm text-amber-800">
                <strong>💡 To fix subscription buttons:</strong> Enter your
                Paddle price IDs above. Get them from your{" "}
                <a
                  href="https://vendors.paddle.com/products"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-amber-900"
                >
                  Paddle Dashboard
                </a>{" "}
                → Products → Price → Copy ID (format: pri_xxxxxxxx).
              </p>
            </div>
          </div>

          {/* Review Gamification Settings */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-yellow-500/10 to-orange-500/10 rounded-lg flex items-center justify-center">
                <Star className="w-5 h-5 text-yellow-600" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-xl">
                  Review Gamification
                </h2>
                <p className="text-gray-500 text-sm">
                  Reward customers with discounts for leaving reviews
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">Enable Review Rewards</p>
                  <p className="text-sm text-gray-500">
                    Give customers a discount code after leaving a review
                  </p>
                </div>
                <Switch
                  checked={reviewRewardEnabled}
                  onCheckedChange={setReviewRewardEnabled}
                />
              </div>

              {reviewRewardEnabled && (
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-3">
                      <Gift className="w-4 h-4 text-yellow-600" />
                      <Label className="font-medium">
                        Discount Percent (%)
                      </Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={reviewRewardPercent}
                        onChange={(e) =>
                          setReviewRewardPercent(parseInt(e.target.value) || 0)
                        }
                        min={1}
                        max={100}
                        className="w-24"
                      />
                      <span className="text-gray-500">%</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      Discount given after submitting a review
                    </p>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="w-4 h-4 text-yellow-600" />
                      <Label className="font-medium">Expiry (Days)</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={reviewRewardExpiryDays}
                        onChange={(e) =>
                          setReviewRewardExpiryDays(
                            parseInt(e.target.value) || 0
                          )
                        }
                        min={1}
                        max={365}
                        className="w-24"
                      />
                      <span className="text-gray-500">days</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-2">
                      How long the discount code is valid
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                onClick={handleSaveReviewSettings}
                disabled={savingReviewSettings}
                className="bg-[#CB0000] hover:bg-[#6900FF]"
              >
                {savingReviewSettings ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Review Settings
              </Button>
            </div>
          </div>

          {/* Volume Tiering Settings */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-linear-to-br from-blue-500/10 to-cyan-500/10 rounded-lg flex items-center justify-center">
                <Layers className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-xl">
                  Volume Tiering
                </h2>
                <p className="text-gray-500 text-sm">
                  Automatic discounts based on cart quantity
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">Enable Volume Discounts</p>
                  <p className="text-sm text-gray-500">
                    Automatically apply discounts when customers buy in bulk
                  </p>
                </div>
                <Switch
                  checked={volumeTiersEnabled}
                  onCheckedChange={setVolumeTiersEnabled}
                />
              </div>

              {volumeTiersEnabled && (
                <div className="space-y-4">
                  {/* Tier 1 */}
                  <div className="p-4 bg-blue-50/50 rounded-lg border border-blue-100">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-full bg-blue-500 text-white text-xs font-bold flex items-center justify-center">
                        1
                      </div>
                      <Input
                        type="text"
                        value={tier1Label}
                        onChange={(e) => setTier1Label(e.target.value)}
                        className="font-medium max-w-[200px] h-8"
                        placeholder="Tier 1 Name"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-gray-500">
                          Min Items
                        </Label>
                        <Input
                          type="number"
                          value={tier1Min}
                          onChange={(e) =>
                            setTier1Min(parseInt(e.target.value) || 0)
                          }
                          min={1}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">
                          Max Items
                        </Label>
                        <Input
                          type="number"
                          value={tier1Max}
                          onChange={(e) =>
                            setTier1Max(parseInt(e.target.value) || 0)
                          }
                          min={tier1Min}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">
                          Discount %
                        </Label>
                        <Input
                          type="number"
                          value={tier1Discount}
                          onChange={(e) =>
                            setTier1Discount(parseInt(e.target.value) || 0)
                          }
                          min={1}
                          max={100}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tier 2 */}
                  <div className="p-4 bg-purple-50/50 rounded-lg border border-purple-100">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-full bg-purple-500 text-white text-xs font-bold flex items-center justify-center">
                        2
                      </div>
                      <Input
                        type="text"
                        value={tier2Label}
                        onChange={(e) => setTier2Label(e.target.value)}
                        className="font-medium max-w-[200px] h-8"
                        placeholder="Tier 2 Name"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-gray-500">
                          Min Items
                        </Label>
                        <Input
                          type="number"
                          value={tier2Min}
                          onChange={(e) =>
                            setTier2Min(parseInt(e.target.value) || 0)
                          }
                          min={tier1Max + 1}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">
                          Max Items
                        </Label>
                        <Input
                          type="number"
                          value={tier2Max}
                          onChange={(e) =>
                            setTier2Max(parseInt(e.target.value) || 0)
                          }
                          min={tier2Min}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">
                          Discount %
                        </Label>
                        <Input
                          type="number"
                          value={tier2Discount}
                          onChange={(e) =>
                            setTier2Discount(parseInt(e.target.value) || 0)
                          }
                          min={tier1Discount + 1}
                          max={100}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tier 3 */}
                  <div className="p-4 bg-green-50/50 rounded-lg border border-green-100">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold flex items-center justify-center">
                        3
                      </div>
                      <Input
                        type="text"
                        value={tier3Label}
                        onChange={(e) => setTier3Label(e.target.value)}
                        className="font-medium max-w-[200px] h-8"
                        placeholder="Tier 3 Name"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-xs text-gray-500">
                          Min Items
                        </Label>
                        <Input
                          type="number"
                          value={tier3Min}
                          onChange={(e) =>
                            setTier3Min(parseInt(e.target.value) || 0)
                          }
                          min={tier2Max + 1}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">
                          Max Items
                        </Label>
                        <Input
                          value="∞"
                          disabled
                          className="mt-1 bg-gray-100"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-gray-500">
                          Discount %
                        </Label>
                        <Input
                          type="number"
                          value={tier3Discount}
                          onChange={(e) =>
                            setTier3Discount(parseInt(e.target.value) || 0)
                          }
                          min={tier2Discount + 1}
                          max={100}
                          className="mt-1"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <Button
                onClick={handleSaveVolumeTiers}
                disabled={savingVolumeTiers}
                className="bg-[#CB0000] hover:bg-[#6900FF]"
              >
                {savingVolumeTiers ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                Save Volume Tier Settings
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
