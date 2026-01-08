"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Loader2,
  Edit2,
  Trash2,
  Search,
  Check,
  X,
  BookOpen,
  Crown,
  Eye,
  EyeOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import { PremiumTooltip } from "@/components/ui/tooltip";
import { toast } from "sonner";

interface Prompt {
  id: string;
  title: string;
  description: string | null;
  prompt_text: string;
  category: string;
  tags: string[];
  target_ai: string;
  is_premium: boolean;
  is_active: boolean;
  usage_count: number;
  rating_avg: number;
  display_order: number;
  created_at: string;
  updated_at: string;
}

const CATEGORIES = [
  { id: "all", label: "All", icon: "📚" },
  { id: "social_media", label: "Social Media", icon: "📱" },
  { id: "email", label: "Email", icon: "📧" },
  { id: "copywriting", label: "Copywriting", icon: "✍️" },
  { id: "sales", label: "Sales", icon: "💰" },
  { id: "marketing", label: "Marketing", icon: "📣" },
  { id: "strategy", label: "Strategy", icon: "🎯" },
  { id: "productivity", label: "Productivity", icon: "⚡" },
  { id: "general", label: "General", icon: "📝" },
];

export default function AdminPromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchPrompts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedCategory !== "all") {
        params.set("category", selectedCategory);
      }
      const response = await fetch(`/api/admin/prompts?${params}`);
      if (response.ok) {
        const data = await response.json();
        setPrompts(data.prompts || []);
      }
    } catch (error) {
      console.error("Error fetching prompts:", error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  const handleSavePrompt = async (prompt: Partial<Prompt>) => {
    try {
      const method = prompt.id ? "PUT" : "POST";
      const response = await fetch("/api/admin/prompts", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prompt),
      });

      if (response.ok) {
        toast.success(prompt.id ? "Prompt updated!" : "Prompt created!");
        await fetchPrompts();
        setEditingPrompt(null);
        setShowCreateModal(false);
      } else {
        toast.error("Failed to save prompt");
      }
    } catch (error) {
      console.error("Error saving prompt:", error);
      toast.error("Failed to save prompt");
    }
  };

  const handleDeletePrompt = async (promptId: string) => {
    if (!confirm("Are you sure you want to delete this prompt?")) return;

    try {
      const response = await fetch(`/api/admin/prompts?id=${promptId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        toast.success("Prompt deleted!");
        await fetchPrompts();
      } else {
        toast.error("Failed to delete prompt");
      }
    } catch (error) {
      console.error("Error deleting prompt:", error);
      toast.error("Failed to delete prompt");
    }
  };

  const handleToggleActive = async (prompt: Prompt) => {
    await handleSavePrompt({ id: prompt.id, is_active: !prompt.is_active });
  };

  const handleTogglePremium = async (prompt: Prompt) => {
    await handleSavePrompt({ id: prompt.id, is_premium: !prompt.is_premium });
  };

  // Filter prompts
  const filteredPrompts = prompts.filter((prompt) => {
    const matchesSearch =
      searchQuery === "" ||
      prompt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prompt.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  // Stats
  const totalPrompts = prompts.length;
  const activePrompts = prompts.filter((p) => p.is_active).length;
  const premiumPrompts = prompts.filter((p) => p.is_premium).length;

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
          title="Prompt Library"
          subtitle="Manage AI prompts for the public library"
          showSearch={false}
        />

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Prompts</p>
                <p className="text-2xl font-bold text-gray-900">
                  {totalPrompts}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <Check className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Active</p>
                <p className="text-2xl font-bold text-gray-900">
                  {activePrompts}
                </p>
              </div>
            </div>
          </AdminCard>

          <AdminCard>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-amber-100 rounded-xl flex items-center justify-center">
                <Crown className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Premium Only</p>
                <p className="text-2xl font-bold text-gray-900">
                  {premiumPrompts}
                </p>
              </div>
            </div>
          </AdminCard>
        </div>

        {/* Filters & Actions */}
        <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-6 shadow-sm">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex flex-1 gap-4 items-center w-full lg:w-auto">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prompts..."
                  className="w-full pl-12 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
                />
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-zh-primary hover:bg-[#A00000] text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Prompt
            </Button>
          </div>
        </div>

        {/* Prompts List */}
        <div className="space-y-4">
          {filteredPrompts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No prompts found</p>
              <Button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 bg-zh-primary hover:bg-[#A00000] text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create First Prompt
              </Button>
            </div>
          ) : (
            filteredPrompts.map((prompt) => (
              <div
                key={prompt.id}
                className={`bg-white rounded-xl border p-5 transition-colors ${
                  prompt.is_active
                    ? "border-gray-100"
                    : "border-gray-200 bg-gray-50"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">
                        {CATEGORIES.find((c) => c.id === prompt.category)
                          ?.icon || "📝"}
                      </span>
                      <h3 className="font-bold text-gray-900 truncate">
                        {prompt.title}
                      </h3>
                      {prompt.is_premium && (
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-xs font-medium rounded-full">
                          Premium
                        </span>
                      )}
                      {!prompt.is_active && (
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-xs font-medium rounded-full">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mb-2 line-clamp-2">
                      {prompt.description || "No description"}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      {prompt.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <PremiumTooltip
                      description={
                        prompt.is_premium ? "Make Free" : "Make Premium"
                      }
                    >
                      <button
                        onClick={() => handleTogglePremium(prompt)}
                        className={`p-2 rounded-lg transition-colors ${
                          prompt.is_premium
                            ? "text-amber-600 bg-amber-50 hover:bg-amber-100"
                            : "text-gray-400 hover:bg-gray-100"
                        }`}
                      >
                        <Crown className="w-4 h-4" />
                      </button>
                    </PremiumTooltip>
                    <PremiumTooltip
                      description={prompt.is_active ? "Hide" : "Show"}
                    >
                      <button
                        onClick={() => handleToggleActive(prompt)}
                        className={`p-2 rounded-lg transition-colors ${
                          prompt.is_active
                            ? "text-green-600 bg-green-50 hover:bg-green-100"
                            : "text-gray-400 hover:bg-gray-100"
                        }`}
                      >
                        {prompt.is_active ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                    </PremiumTooltip>
                    <PremiumTooltip description="Edit">
                      <button
                        onClick={() => setEditingPrompt(prompt)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </PremiumTooltip>
                    <PremiumTooltip description="Delete">
                      <button
                        onClick={() => handleDeletePrompt(prompt.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </PremiumTooltip>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Edit/Create Modal */}
        {(editingPrompt || showCreateModal) && (
          <PromptModal
            prompt={editingPrompt}
            onSave={handleSavePrompt}
            onClose={() => {
              setEditingPrompt(null);
              setShowCreateModal(false);
            }}
          />
        )}
      </main>
    </div>
  );
}

// Prompt Modal Component
function PromptModal({
  prompt,
  onSave,
  onClose,
}: {
  prompt: Prompt | null;
  onSave: (prompt: Partial<Prompt>) => void;
  onClose: () => void;
}) {
  const [formData, setFormData] = useState<Partial<Prompt>>(
    prompt || {
      title: "",
      description: "",
      prompt_text: "",
      category: "general",
      tags: [],
      target_ai: "universal",
      is_premium: false,
      is_active: true,
      display_order: 0,
    }
  );
  const [tagsText, setTagsText] = useState((prompt?.tags || []).join(", "));
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const tags = tagsText
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t);

    await onSave({
      ...formData,
      tags,
    });

    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {prompt ? "Edit Prompt" : "Create Prompt"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title
            </label>
            <input
              type="text"
              value={formData.title || ""}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              required
            />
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
              placeholder="Brief description of what this prompt does"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={formData.category || "general"}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              >
                {CATEGORIES.filter((c) => c.id !== "all").map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.icon} {cat.label}
                  </option>
                ))}
              </select>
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
                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags (comma-separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="marketing, social media, viral"
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Prompt Text
            </label>
            <textarea
              value={formData.prompt_text || ""}
              onChange={(e) =>
                setFormData({ ...formData, prompt_text: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary font-mono text-sm"
              rows={10}
              placeholder="Enter the full prompt text with [PLACEHOLDERS] for user customization..."
              required
            />
          </div>

          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_premium || false}
                onChange={(e) =>
                  setFormData({ ...formData, is_premium: e.target.checked })
                }
                className="w-4 h-4 text-zh-primary rounded focus:ring-zh-primary"
              />
              <span className="text-sm text-gray-700">Premium Only</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active ?? true}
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
                "Save Prompt"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
