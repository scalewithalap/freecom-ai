"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Save,
  X,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  GripVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { toast } from "sonner";

interface ContentType {
  id: string;
  key: string;
  label: string;
  icon: string;
  system_prompt: string | null;
  placeholder: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface FormData {
  id?: string;
  key: string;
  label: string;
  icon: string;
  system_prompt: string;
  placeholder: string;
  display_order: number;
  is_active: boolean;
}

const defaultFormData: FormData = {
  key: "",
  label: "",
  icon: "✨",
  system_prompt: "",
  placeholder: "",
  display_order: 0,
  is_active: true,
};

// Common emoji icons for content types
const EMOJI_OPTIONS = [
  "📱",
  "📧",
  "✉️",
  "🛍️",
  "📝",
  "📢",
  "💬",
  "🎯",
  "✨",
  "🚀",
  "💡",
  "🔥",
  "⭐",
  "💎",
  "🎨",
  "📊",
  "🎬",
  "🎯",
];

export default function ContentTypesPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const fetchContentTypes = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/content-types");
      if (res.ok) {
        const data = await res.json();
        setContentTypes(data.contentTypes || []);
      }
    } catch (error) {
      console.error("Error fetching content types:", error);
      toast.error("Failed to fetch content types");
    }
  }, []);

  useEffect(() => {
    async function checkAdminAndFetch() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();
        setIsAdmin(authData.isAdmin);

        if (authData.isAdmin) {
          await fetchContentTypes();
        }
      } catch {
        setIsAdmin(false);
      }
      setLoading(false);
    }
    checkAdminAndFetch();
  }, [fetchContentTypes]);

  const generateKey = (label: string) => {
    return label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/(^_|_$)/g, "");
  };

  const handleLabelChange = (label: string) => {
    setFormData((prev) => ({
      ...prev,
      label,
      key: prev.id ? prev.key : generateKey(label),
    }));
  };

  const openCreateModal = () => {
    setFormData({
      ...defaultFormData,
      display_order: contentTypes.length + 1,
    });
    setShowModal(true);
  };

  const openEditModal = (ct: ContentType) => {
    setFormData({
      id: ct.id,
      key: ct.key,
      label: ct.label,
      icon: ct.icon,
      system_prompt: ct.system_prompt || "",
      placeholder: ct.placeholder || "",
      display_order: ct.display_order,
      is_active: ct.is_active,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.label || !formData.key) {
      toast.error("Label and key are required");
      return;
    }

    setSaving(true);
    try {
      const method = formData.id ? "PUT" : "POST";
      const res = await fetch("/api/admin/content-types", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success(
          formData.id ? "Content type updated" : "Content type created"
        );
        setShowModal(false);
        await fetchContentTypes();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to save");
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error("Failed to save content type");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this content type?")) return;

    setDeleting(id);
    try {
      const res = await fetch(`/api/admin/content-types?id=${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Content type deleted");
        await fetchContentTypes();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to delete");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Failed to delete content type");
    } finally {
      setDeleting(null);
    }
  };

  const handleToggleActive = async (ct: ContentType) => {
    try {
      const res = await fetch("/api/admin/content-types", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ct.id, is_active: !ct.is_active }),
      });

      if (res.ok) {
        toast.success(
          ct.is_active ? "Content type deactivated" : "Content type activated"
        );
        await fetchContentTypes();
      }
    } catch (error) {
      console.error("Toggle error:", error);
      toast.error("Failed to update status");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button className="bg-zh-primary hover:bg-purple-600 text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const activeCount = contentTypes.filter((ct) => ct.is_active).length;
  const inactiveCount = contentTypes.length - activeCount;

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8 transition-all duration-300">
        <AdminHeader
          title="Content Types"
          subtitle="Manage AI Studio content type templates"
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <AdminCard className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Total Types</p>
              <p className="text-2xl font-bold text-gray-900">
                {contentTypes.length}
              </p>
            </div>
          </AdminCard>

          <AdminCard className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <ToggleRight className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active</p>
              <p className="text-2xl font-bold text-gray-900">{activeCount}</p>
            </div>
          </AdminCard>

          <AdminCard className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
              <ToggleLeft className="w-6 h-6 text-gray-600" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Inactive</p>
              <p className="text-2xl font-bold text-gray-900">
                {inactiveCount}
              </p>
            </div>
          </AdminCard>
        </div>

        {/* Content Types Table */}
        <AdminCard>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">
              All Content Types
            </h2>
            <Button
              onClick={openCreateModal}
              className="bg-zh-primary hover:bg-purple-600 text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Content Type
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">
                    Order
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">
                    Icon
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">
                    Label
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">
                    Key
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {contentTypes.map((ct) => (
                  <tr
                    key={ct.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 text-gray-400">
                        <GripVertical className="w-4 h-4" />
                        <span className="text-sm">{ct.display_order}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-2xl">{ct.icon}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-gray-900">
                        {ct.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                        {ct.key}
                      </code>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleActive(ct)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                          ct.is_active
                            ? "bg-green-100 text-green-700 hover:bg-green-200"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {ct.is_active ? (
                          <>
                            <ToggleRight className="w-3 h-3" />
                            Active
                          </>
                        ) : (
                          <>
                            <ToggleLeft className="w-3 h-3" />
                            Inactive
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditModal(ct)}
                          className="text-gray-600 hover:text-zh-primary"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(ct.id)}
                          disabled={deleting === ct.id}
                          className="text-gray-600 hover:text-red-600"
                        >
                          {deleting === ct.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {contentTypes.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      No content types found. Click &quot;Add Content Type&quot;
                      to create one.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </AdminCard>

        {/* Info Card */}
        <AdminCard className="mt-6 bg-purple-50 border-purple-200">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-semibold text-purple-900 mb-1">
                About Content Types
              </h3>
              <p className="text-sm text-purple-700">
                Content types define the templates available in AI Content
                Studio. Each type has a system prompt that instructs the AI on
                how to generate content. New content types added here will
                automatically appear in the studio dropdown.
              </p>
            </div>
          </div>
        </AdminCard>
      </main>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {formData.id ? "Edit Content Type" : "Create Content Type"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="label">Label *</Label>
                  <Input
                    id="label"
                    value={formData.label}
                    onChange={(e) => handleLabelChange(e.target.value)}
                    placeholder="e.g., Social Media Post"
                  />
                </div>
                <div>
                  <Label htmlFor="key">Key *</Label>
                  <Input
                    id="key"
                    value={formData.key}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, key: e.target.value }))
                    }
                    placeholder="e.g., social_post"
                    className="font-mono"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Used for API identification
                  </p>
                </div>
              </div>

              {/* Icon Selection */}
              <div>
                <Label>Icon</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {EMOJI_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, icon: emoji }))
                      }
                      className={`w-10 h-10 text-xl rounded-lg border-2 transition-colors ${
                        formData.icon === emoji
                          ? "border-zh-primary bg-red-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              {/* Placeholder */}
              <div>
                <Label htmlFor="placeholder">Input Placeholder</Label>
                <Input
                  id="placeholder"
                  value={formData.placeholder}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      placeholder: e.target.value,
                    }))
                  }
                  placeholder="e.g., What would you like to post about?"
                />
              </div>

              {/* System Prompt - Rich Text Editor */}
              <div>
                <Label htmlFor="system_prompt">System Prompt</Label>
                <p className="text-sm text-gray-500 mb-2">
                  Instructions for the AI on how to generate this type of
                  content
                </p>
                <RichTextEditor
                  value={formData.system_prompt}
                  onChange={(value) =>
                    setFormData((prev) => ({ ...prev, system_prompt: value }))
                  }
                  placeholder="Enter the system prompt that will guide the AI..."
                  minHeight={200}
                />
              </div>

              {/* Display Order & Active */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="display_order">Display Order</Label>
                  <Input
                    id="display_order"
                    type="number"
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        display_order: parseInt(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
                <div className="flex items-center gap-3 pt-6">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        is_active: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded border-gray-300"
                  />
                  <Label htmlFor="is_active" className="cursor-pointer">
                    Active
                  </Label>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                className="bg-zh-primary hover:bg-purple-600 text-white"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Save className="w-4 h-4 mr-2" />
                )}
                {formData.id ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
