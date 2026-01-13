"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Loader2,
  Edit2,
  Trash2,
  Check,
  X,
  Sparkles,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import { PremiumTooltip } from "@/components/ui/tooltip";

interface CreditPack {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  credits: number;
  price: number;
  currency: string;
  badge_text: string | null;
  badge_color: string;
  is_popular: boolean;
  is_active: boolean;
  display_order: number;
  paddle_price_id: string | null;
}

export default function CreditPacksPage() {
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingPack, setEditingPack] = useState<CreditPack | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchPacks = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/subscriptions/credit-packs");
      if (response.ok) {
        const data = await response.json();
        setPacks(data.packs || []);
      }
    } catch (error) {
      console.error("Error fetching credit packs:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPacks();
  }, [fetchPacks]);

  const handleSavePack = async (pack: Partial<CreditPack>) => {
    try {
      const method = pack.id ? "PUT" : "POST";
      const response = await fetch("/api/admin/subscriptions/credit-packs", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pack),
      });

      if (response.ok) {
        await fetchPacks();
        setEditingPack(null);
        setShowCreateModal(false);
      }
    } catch (error) {
      console.error("Error saving credit pack:", error);
    }
  };

  const handleDeletePack = async (packId: string) => {
    if (!confirm("Are you sure you want to delete this credit pack?")) return;

    try {
      const response = await fetch(
        `/api/admin/subscriptions/credit-packs?id=${packId}`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        await fetchPacks();
      }
    } catch (error) {
      console.error("Error deleting credit pack:", error);
    }
  };

  const handleToggleActive = async (pack: CreditPack) => {
    await handleSavePack({ ...pack, is_active: !pack.is_active });
  };

  // Stats
  const totalPacks = packs.length;
  const activePacks = packs.filter((p) => p.is_active).length;
  const avgPricePerCredit =
    packs.length > 0
      ? packs.reduce((sum, p) => sum + p.price / p.credits, 0) / packs.length
      : 0;

  if (isLoading) {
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
          title="Credit Packs"
          subtitle="Manage top-up credit packs for additional AI usage"
          showSearch={false}
        />

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Packs</p>
                <p className="text-2xl font-bold text-gray-900">{totalPacks}</p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Check className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active Packs</p>
                <p className="text-2xl font-bold text-gray-900">
                  {activePacks}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Avg $/Credit</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${avgPricePerCredit.toFixed(3)}
                </p>
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Credit Packs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {packs.map((pack) => (
            <AdminCard key={pack.id}>
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-gray-900">{pack.name}</h3>
                    {pack.is_popular && (
                      <span className="px-2 py-0.5 bg-us-primary text-white text-xs font-medium rounded-full">
                        Popular
                      </span>
                    )}
                    {!pack.is_active && (
                      <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-xs font-medium rounded-full">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {pack.description || pack.slug}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <PremiumTooltip description="Edit pack">
                    <button
                      onClick={() => setEditingPack(pack)}
                      className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </PremiumTooltip>
                  <PremiumTooltip
                    description={pack.is_active ? "Deactivate" : "Activate"}
                  >
                    <button
                      onClick={() => handleToggleActive(pack)}
                      className={`p-2 rounded-lg transition-colors ${
                        pack.is_active
                          ? "text-green-600 hover:bg-green-50"
                          : "text-gray-400 hover:bg-gray-100"
                      }`}
                    >
                      {pack.is_active ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <X className="w-4 h-4" />
                      )}
                    </button>
                  </PremiumTooltip>
                  <PremiumTooltip description="Delete pack">
                    <button
                      onClick={() => handleDeletePack(pack.id)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </PremiumTooltip>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-linear-to-r from-purple-50 to-blue-50 rounded-xl mb-4">
                <div>
                  <p className="text-3xl font-bold text-gray-900">
                    {pack.credits}
                  </p>
                  <p className="text-sm text-gray-500">Credits</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-us-primary">
                    ${pack.price}
                  </p>
                  <p className="text-sm text-gray-500">
                    ${(pack.price / pack.credits).toFixed(3)}/credit
                  </p>
                </div>
              </div>

              {pack.paddle_price_id ? (
                <p className="text-xs text-green-600 bg-green-50 px-3 py-1.5 rounded-lg">
                  ✓ Paddle: {pack.paddle_price_id}
                </p>
              ) : (
                <p className="text-xs text-amber-600 bg-amber-50 px-3 py-1.5 rounded-lg">
                  ⚠ No Paddle Price ID configured
                </p>
              )}
            </AdminCard>
          ))}

          {/* Add New Pack Card */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="border-2 border-dashed border-gray-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 text-gray-400 hover:border-us-primary hover:text-us-primary transition-colors min-h-[200px]"
          >
            <Plus className="w-8 h-8" />
            <span className="font-medium">Add Credit Pack</span>
          </button>
        </div>

        {/* Edit Modal */}
        {(editingPack || showCreateModal) && (
          <PackEditModal
            pack={editingPack}
            onSave={handleSavePack}
            onClose={() => {
              setEditingPack(null);
              setShowCreateModal(false);
            }}
          />
        )}
      </main>
    </div>
  );
}

// Pack Edit Modal Component
function PackEditModal({
  pack,
  onSave,
  onClose,
}: {
  pack: CreditPack | null;
  onSave: (pack: Partial<CreditPack>) => void;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState<Partial<CreditPack>>(
    pack || {
      name: "",
      slug: "",
      description: "",
      credits: 50,
      price: 10,
      currency: "USD",
      badge_text: "",
      badge_color: "#6366f1",
      is_popular: false,
      is_active: true,
      display_order: 0,
      paddle_price_id: "",
    }
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await onSave(formData);
    setIsSaving(false);
  };

  // Auto-generate slug from name
  const handleNameChange = (name: string) => {
    setFormData({
      ...formData,
      name,
      slug: pack ? formData.slug : name.toLowerCase().replace(/\s+/g, "-"),
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {pack ? "Edit Credit Pack" : "Create Credit Pack"}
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
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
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
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={formData.description || ""}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Perfect for occasional extra usage"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Credits
              </label>
              <input
                type="number"
                value={formData.credits || 0}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    credits: parseInt(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
                required
                min="1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price ($)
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
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
                required
                min="0.01"
              />
            </div>
          </div>

          {formData.credits && formData.price ? (
            <div className="bg-gray-50 rounded-xl p-4">
              <p className="text-sm text-gray-600">
                Price per credit:{" "}
                <span className="font-bold text-gray-900">
                  ${(formData.price / formData.credits).toFixed(3)}
                </span>
              </p>
            </div>
          ) : null}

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
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Display Order
            </label>
            <input
              type="number"
              value={formData.display_order || 0}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  display_order: parseInt(e.target.value),
                })
              }
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
            />
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_popular || false}
                onChange={(e) =>
                  setFormData({ ...formData, is_popular: e.target.checked })
                }
                className="w-4 h-4 text-us-primary rounded focus:ring-us-primary"
              />
              <span className="text-sm text-gray-700">Mark as Popular</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active !== false}
                onChange={(e) =>
                  setFormData({ ...formData, is_active: e.target.checked })
                }
                className="w-4 h-4 text-us-primary rounded focus:ring-us-primary"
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
              className="bg-us-primary hover:bg-[#A00000] text-white"
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Pack"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
