"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  Save,
  ArrowLeft,
  Clock,
  MousePointer,
  ScrollText,
  Users,
  UserX,
  User,
  Sparkles,
  Layout,
  LayoutList,
  MoveUp,
  MoveRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface PopupFormData {
  name: string;
  slug: string;
  is_active: boolean;
  target_audience: string;
  trigger_type: string;
  trigger_delay_seconds: number;
  trigger_scroll_percent: number;
  frequency: string;
  cooldown_hours: number;
  position: string;
  animation: string;
  title: string;
  description: string;
  button_text: string;
  button_url: string;
  image_url: string;
  success_title: string;
  success_message: string;
  footer_text: string;
  show_email_field: boolean;
  show_name_field: boolean;
  email_required: boolean;
}

const defaultFormData: PopupFormData = {
  name: "",
  slug: "",
  is_active: true,
  target_audience: "first_time",
  trigger_type: "time_delay",
  trigger_delay_seconds: 10,
  trigger_scroll_percent: 50,
  frequency: "once_per_user",
  cooldown_hours: 24,
  position: "center",
  animation: "fade",
  title: "",
  description: "",
  button_text: "Submit",
  button_url: "",
  image_url: "",
  success_title: "Success!",
  success_message: "Thank you for subscribing!",
  footer_text: "No spam, ever. Unsubscribe anytime.",
  show_email_field: true,
  show_name_field: false,
  email_required: true,
};

export default function AdminPopupEditPage() {
  const params = useParams();
  const router = useRouter();
  const popupId = params.id as string;
  const isNew = popupId === "new";

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<PopupFormData>(defaultFormData);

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

        if (!isNew) {
          const popupRes = await fetch(`/api/admin/popups/${popupId}`);
          if (popupRes.ok) {
            const data = await popupRes.json();
            setFormData({
              ...defaultFormData,
              ...data.popup,
              description: data.popup.description || "",
              button_url: data.popup.button_url || "",
              image_url: data.popup.image_url || "",
            });
          }
        }
      } catch (error) {
        console.error("Error loading data:", error);
      }
      setLoading(false);
    }

    loadData();
  }, [popupId, isNew]);

  const handleChange = (
    field: keyof PopupFormData,
    value: string | number | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Auto-generate slug from name
    if (field === "name" && typeof value === "string") {
      const slug = value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      setFormData((prev) => ({ ...prev, slug }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const url = isNew ? "/api/admin/popups" : `/api/admin/popups/${popupId}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success(isNew ? "Popup created!" : "Popup updated!");
        router.push("/admin/popups");
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to save popup");
      }
    } catch {
      toast.error("Failed to save popup");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-us-primary animate-spin" />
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
            <Button className="bg-us-primary hover:bg-purple-600 text-white">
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
        <div className="mb-6">
          <Link
            href="/admin/popups"
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Popups
          </Link>
          <AdminHeader
            title={isNew ? "Create Popup" : "Edit Popup"}
            subtitle="Configure popup targeting, triggers, and content"
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              Basic Information
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Label>Popup Name</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => handleChange("name", e.target.value)}
                  placeholder="First Order Discount"
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Slug</Label>
                <Input
                  value={formData.slug}
                  onChange={(e) => handleChange("slug", e.target.value)}
                  placeholder="first-order-discount"
                  required
                  className="mt-1"
                />
              </div>
              <div className="md:col-span-2 flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">Active Status</p>
                  <p className="text-sm text-gray-500">
                    Enable or disable this popup
                  </p>
                </div>
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(v) => handleChange("is_active", v)}
                />
              </div>
            </div>
          </div>

          {/* Targeting */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-500" />
              Targeting
            </h2>
            <div className="grid md:grid-cols-4 gap-4">
              {[
                { value: "all", label: "All Visitors", icon: Users },
                { value: "guests", label: "Guests Only", icon: UserX },
                { value: "logged_in", label: "Logged In", icon: User },
                { value: "first_time", label: "First-Time", icon: Sparkles },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleChange("target_audience", option.value)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    formData.target_audience === option.value
                      ? "border-us-primary bg-red-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <option.icon
                    className={`w-6 h-6 mx-auto mb-2 ${
                      formData.target_audience === option.value
                        ? "text-us-primary"
                        : "text-gray-400"
                    }`}
                  />
                  <p className="text-sm font-medium">{option.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Triggers */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-green-500" />
              Trigger Settings
            </h2>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {[
                { value: "time_delay", label: "Time Delay", icon: Clock },
                {
                  value: "exit_intent",
                  label: "Exit Intent",
                  icon: MousePointer,
                },
                {
                  value: "scroll_depth",
                  label: "Scroll Depth",
                  icon: ScrollText,
                },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleChange("trigger_type", option.value)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    formData.trigger_type === option.value
                      ? "border-us-primary bg-red-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <option.icon
                    className={`w-6 h-6 mx-auto mb-2 ${
                      formData.trigger_type === option.value
                        ? "text-us-primary"
                        : "text-gray-400"
                    }`}
                  />
                  <p className="text-sm font-medium">{option.label}</p>
                </button>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {formData.trigger_type === "time_delay" && (
                <div>
                  <Label>Delay (seconds)</Label>
                  <Input
                    type="number"
                    value={formData.trigger_delay_seconds}
                    onChange={(e) =>
                      handleChange(
                        "trigger_delay_seconds",
                        parseInt(e.target.value) || 0
                      )
                    }
                    min={1}
                    max={300}
                    className="mt-1"
                  />
                </div>
              )}
              {formData.trigger_type === "scroll_depth" && (
                <div>
                  <Label>Scroll Percentage</Label>
                  <Input
                    type="number"
                    value={formData.trigger_scroll_percent}
                    onChange={(e) =>
                      handleChange(
                        "trigger_scroll_percent",
                        parseInt(e.target.value) || 0
                      )
                    }
                    min={10}
                    max={100}
                    className="mt-1"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Frequency */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4">
              Display Frequency
            </h2>
            <div className="grid md:grid-cols-3 gap-4 mb-6">
              {[
                { value: "once_per_user", label: "Once per User" },
                { value: "once_per_session", label: "Once per Session" },
                { value: "every_visit", label: "Every Visit" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleChange("frequency", option.value)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    formData.frequency === option.value
                      ? "border-us-primary bg-red-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <p className="text-sm font-medium">{option.label}</p>
                </button>
              ))}
            </div>
            <div>
              <Label>Cooldown Period (hours)</Label>
              <Input
                type="number"
                value={formData.cooldown_hours}
                onChange={(e) =>
                  handleChange("cooldown_hours", parseInt(e.target.value) || 0)
                }
                min={0}
                max={720}
                className="mt-1 max-w-xs"
              />
              <p className="text-xs text-gray-500 mt-1">
                Time before showing again after dismissal
              </p>
            </div>
          </div>

          {/* Positioning */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2">
              <Layout className="w-5 h-5 text-orange-500" />
              Positioning
            </h2>
            <div className="grid md:grid-cols-4 gap-4 mb-6">
              {[
                { value: "center", label: "Center Modal", icon: LayoutList },
                {
                  value: "bottom_right",
                  label: "Bottom Right",
                  icon: MoveRight,
                },
                { value: "bottom_left", label: "Bottom Left", icon: MoveRight },
                { value: "top_bar", label: "Top Bar", icon: MoveUp },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleChange("position", option.value)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    formData.position === option.value
                      ? "border-us-primary bg-red-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <option.icon
                    className={`w-6 h-6 mx-auto mb-2 ${
                      formData.position === option.value
                        ? "text-us-primary"
                        : "text-gray-400"
                    }`}
                  />
                  <p className="text-sm font-medium">{option.label}</p>
                </button>
              ))}
            </div>
            <div>
              <Label>Animation</Label>
              <select
                value={formData.animation}
                onChange={(e) => handleChange("animation", e.target.value)}
                className="mt-1 w-full max-w-xs px-3 py-2 border rounded-md text-sm"
              >
                <option value="fade">Fade In</option>
                <option value="slide_up">Slide Up</option>
                <option value="slide_in">Slide In</option>
              </select>
            </div>
          </div>

          {/* Content */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4">Content</h2>
            <div className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  placeholder="Get 10% Off Your First Order"
                  required
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Description</Label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  placeholder="Join our newsletter..."
                  className="mt-1 w-full px-3 py-2 border rounded-md text-sm min-h-[100px]"
                />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Button Text</Label>
                  <Input
                    value={formData.button_text}
                    onChange={(e) =>
                      handleChange("button_text", e.target.value)
                    }
                    placeholder="Get My 10% Off"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Button URL (optional)</Label>
                  <Input
                    value={formData.button_url}
                    onChange={(e) => handleChange("button_url", e.target.value)}
                    placeholder="/signup"
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label>Image URL (optional)</Label>
                <Input
                  value={formData.image_url}
                  onChange={(e) => handleChange("image_url", e.target.value)}
                  placeholder="https://..."
                  className="mt-1"
                />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Success Title</Label>
                  <Input
                    value={formData.success_title}
                    onChange={(e) =>
                      handleChange("success_title", e.target.value)
                    }
                    placeholder="You're In! 🎉"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Success Message</Label>
                  <Input
                    value={formData.success_message}
                    onChange={(e) =>
                      handleChange("success_message", e.target.value)
                    }
                    placeholder="Thanks for subscribing!"
                    className="mt-1"
                  />
                </div>
              </div>
              <div>
                <Label>Footer Text</Label>
                <Input
                  value={formData.footer_text}
                  onChange={(e) => handleChange("footer_text", e.target.value)}
                  placeholder="No spam, ever."
                  className="mt-1"
                />
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="font-heading font-bold text-lg mb-4">Form Fields</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">Email Field</p>
                  <p className="text-sm text-gray-500">
                    Show email input field
                  </p>
                </div>
                <Switch
                  checked={formData.show_email_field}
                  onCheckedChange={(v) => handleChange("show_email_field", v)}
                />
              </div>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">Name Field</p>
                  <p className="text-sm text-gray-500">
                    Show first name input field
                  </p>
                </div>
                <Switch
                  checked={formData.show_name_field}
                  onCheckedChange={(v) => handleChange("show_name_field", v)}
                />
              </div>
              {formData.show_email_field && (
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium">Email Required</p>
                    <p className="text-sm text-gray-500">
                      Make email a required field
                    </p>
                  </div>
                  <Switch
                    checked={formData.email_required}
                    onCheckedChange={(v) => handleChange("email_required", v)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-4">
            <Link href="/admin/popups">
              <Button variant="outline">Cancel</Button>
            </Link>
            <Button
              type="submit"
              disabled={saving}
              className="bg-us-primary hover:bg-purple-600"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              {isNew ? "Create Popup" : "Save Changes"}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
