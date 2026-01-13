"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Layers,
  Plus,
  AlertCircle,
  Loader2,
  Edit,
  Trash2,
  Users,
  CheckCircle,
  Clock,
  X,
  ChevronRight,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface DripCampaign {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  trigger_conditions: Record<string, unknown>;
  is_active: boolean;
  total_enrolled: number;
  total_completed: number;
  created_at: string;
  steps?: DripStep[];
  enrollmentStats?: {
    active: number;
    completed: number;
    total: number;
  };
}

interface DripStep {
  id?: string;
  step_order: number;
  step_name: string;
  delay_days: number;
  delay_hours: number;
  subject: string;
  preview_text: string;
  html_content: string;
  sent_count?: number;
  open_count?: number;
  click_count?: number;
}

interface Stats {
  total: number;
  active: number;
  totalEnrolled: number;
  totalCompleted: number;
}

const TRIGGER_TYPES = [
  { value: "new_subscriber", label: "New Subscriber" },
  { value: "post_purchase", label: "Post Purchase" },
  { value: "manual", label: "Manual Enrollment" },
  { value: "segment_entry", label: "Segment Entry" },
];

export default function AdminDripCampaignsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<DripCampaign[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<DripCampaign | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);
  const [expandedCampaign, setExpandedCampaign] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    trigger_type: "new_subscriber",
    is_active: true,
    steps: [
      {
        step_order: 1,
        step_name: "Step 1",
        delay_days: 1,
        delay_hours: 0,
        subject: "",
        preview_text: "",
        html_content: "",
      },
    ] as DripStep[],
  });

  useEffect(() => {
    fetchCampaigns();
  }, []);

  async function fetchCampaigns() {
    try {
      const res = await fetch("/api/admin/drip-campaigns?includeSteps=true");
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data.campaigns || []);
        setStats(data.stats);
        setIsAdmin(true);
      } else if (res.status === 403) {
        setIsAdmin(false);
      }
    } catch {
      setIsAdmin(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        ...(editingCampaign ? { id: editingCampaign.id } : {}),
        name: formData.name,
        description: formData.description,
        trigger_type: formData.trigger_type,
        is_active: formData.is_active,
        steps: formData.steps,
      };

      const res = await fetch("/api/admin/drip-campaigns", {
        method: editingCampaign ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        fetchCampaigns();
        closeModal();
      }
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(campaign: DripCampaign) {
    setToggling(campaign.id);
    try {
      const res = await fetch("/api/admin/drip-campaigns", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: campaign.id,
          is_active: !campaign.is_active,
        }),
      });

      if (res.ok) {
        fetchCampaigns();
      }
    } catch (err) {
      console.error("Toggle error:", err);
    } finally {
      setToggling(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this drip campaign?")) return;

    try {
      const res = await fetch(`/api/admin/drip-campaigns?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchCampaigns();
      } else {
        const error = await res.json();
        alert(error.error);
      }
    } catch (err) {
      console.error("Delete error:", err);
    }
  }

  function addStep() {
    const newStep: DripStep = {
      step_order: formData.steps.length + 1,
      step_name: `Step ${formData.steps.length + 1}`,
      delay_days: 1,
      delay_hours: 0,
      subject: "",
      preview_text: "",
      html_content: "",
    };
    setFormData({ ...formData, steps: [...formData.steps, newStep] });
  }

  function removeStep(index: number) {
    if (formData.steps.length <= 1) return;
    const newSteps = formData.steps
      .filter((_, i) => i !== index)
      .map((step, i) => ({ ...step, step_order: i + 1 }));
    setFormData({ ...formData, steps: newSteps });
  }

  function updateStep(
    index: number,
    field: keyof DripStep,
    value: string | number
  ) {
    const newSteps = [...formData.steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setFormData({ ...formData, steps: newSteps });
  }

  function openCreateModal() {
    setEditingCampaign(null);
    setFormData({
      name: "",
      description: "",
      trigger_type: "new_subscriber",
      is_active: true,
      steps: [
        {
          step_order: 1,
          step_name: "Step 1",
          delay_days: 1,
          delay_hours: 0,
          subject: "",
          preview_text: "",
          html_content: "",
        },
      ],
    });
    setShowModal(true);
  }

  function openEditModal(campaign: DripCampaign) {
    setEditingCampaign(campaign);
    setFormData({
      name: campaign.name,
      description: campaign.description || "",
      trigger_type: campaign.trigger_type,
      is_active: campaign.is_active,
      steps: campaign.steps?.length
        ? campaign.steps.map((s) => ({
            ...s,
            step_name: s.step_name || `Step ${s.step_order}`,
            preview_text: s.preview_text || "",
            html_content: s.html_content || "",
          }))
        : [
            {
              step_order: 1,
              step_name: "Step 1",
              delay_days: 1,
              delay_hours: 0,
              subject: "",
              preview_text: "",
              html_content: "",
            },
          ],
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingCampaign(null);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-us-primary" />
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
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <AdminSidebar />

      <main className="admin-main-content flex-1 p-8">
        {/* Header */}
        <AdminHeader
          title="Drip Campaigns"
          subtitle="Create automated email sequences that nurture your audience"
          actions={
            <Button
              onClick={openCreateModal}
              className="bg-us-primary hover:bg-[#a00000]"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Drip Campaign
            </Button>
          }
        />

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Total Campaigns</p>
              <p className="font-heading text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Active</p>
              <p className="font-heading text-2xl font-bold text-green-600">
                {stats.active}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Total Enrolled</p>
              <p className="font-heading text-2xl font-bold text-blue-600">
                {stats.totalEnrolled}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Completed Journeys</p>
              <p className="font-heading text-2xl font-bold text-purple-600">
                {stats.totalCompleted}
              </p>
            </div>
          </div>
        )}

        {/* Campaigns List */}
        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 shadow-sm border border-gray-100 text-center">
              <Layers className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">
                No drip campaigns yet. Create your first sequence!
              </p>
            </div>
          ) : (
            campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
              >
                {/* Campaign Header */}
                <div className="p-6 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() =>
                        setExpandedCampaign(
                          expandedCampaign === campaign.id ? null : campaign.id
                        )
                      }
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <ChevronRight
                        className={`w-5 h-5 transition-transform ${
                          expandedCampaign === campaign.id ? "rotate-90" : ""
                        }`}
                      />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900">
                          {campaign.name}
                        </h3>
                        <span
                          className={`px-2 py-0.5 text-xs rounded-full ${
                            campaign.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {campaign.is_active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500">
                        {
                          TRIGGER_TYPES.find(
                            (t) => t.value === campaign.trigger_type
                          )?.label
                        }{" "}
                        • {campaign.steps?.length || 0} steps
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {campaign.enrollmentStats?.active || 0} active
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" />
                        {campaign.enrollmentStats?.completed || 0} completed
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggle(campaign)}
                        disabled={toggling === campaign.id}
                        className={`transition ${
                          campaign.is_active
                            ? "text-green-500"
                            : "text-gray-300"
                        }`}
                      >
                        {toggling === campaign.id ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : campaign.is_active ? (
                          <ToggleRight className="w-8 h-8" />
                        ) : (
                          <ToggleLeft className="w-8 h-8" />
                        )}
                      </button>
                      <button
                        onClick={() => openEditModal(campaign)}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(campaign.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Steps Timeline */}
                {expandedCampaign === campaign.id && campaign.steps && (
                  <div className="border-t border-gray-100 px-6 py-4 bg-gray-50">
                    <div className="relative">
                      {/* Timeline Line */}
                      <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200" />

                      {/* Steps */}
                      {campaign.steps.map((step, index) => (
                        <div
                          key={step.id || index}
                          className="relative flex items-start gap-4 pb-6 last:pb-0"
                        >
                          {/* Step Circle */}
                          <div className="relative z-10 flex items-center justify-center w-12 h-12 rounded-full bg-white border-2 border-gray-200 text-gray-600 font-medium">
                            {index + 1}
                          </div>

                          {/* Step Content */}
                          <div className="flex-1 bg-white rounded-lg p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium text-gray-900">
                                {step.step_name || `Step ${step.step_order}`}
                              </h4>
                              <span className="flex items-center gap-1 text-xs text-gray-500">
                                <Clock className="w-3 h-3" />
                                {step.delay_days}d {step.delay_hours}h after
                                previous
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 truncate">
                              {step.subject}
                            </p>
                            {(step.sent_count || 0) > 0 && (
                              <div className="flex gap-4 mt-2 text-xs text-gray-500">
                                <span>{step.sent_count} sent</span>
                                <span>
                                  {step.sent_count && step.open_count
                                    ? `${((step.open_count / step.sent_count) * 100).toFixed(1)}% opened`
                                    : "—"}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Create/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold">
                  {editingCampaign ? "Edit Drip Campaign" : "New Drip Campaign"}
                </h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Name & Trigger */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Campaign Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary"
                      placeholder="e.g., Welcome Series"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Entry Trigger
                    </label>
                    <select
                      value={formData.trigger_type}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          trigger_type: e.target.value,
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    >
                      {TRIGGER_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description{" "}
                    <span className="text-gray-400 font-normal">
                      (optional)
                    </span>
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={2}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    placeholder="Internal notes about this campaign"
                  />
                </div>

                {/* Steps */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <label className="text-sm font-medium text-gray-700">
                      Email Steps
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addStep}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Step
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {formData.steps.map((step, index) => (
                      <div
                        key={index}
                        className="border border-gray-200 rounded-lg p-4 bg-gray-50"
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-200 text-gray-600 text-sm font-medium shrink-0 mt-1">
                            {index + 1}
                          </div>
                          <div className="flex-1 space-y-3">
                            <div className="grid grid-cols-3 gap-3">
                              <input
                                type="text"
                                value={step.step_name}
                                onChange={(e) =>
                                  updateStep(index, "step_name", e.target.value)
                                }
                                className="px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                placeholder="Step name"
                              />
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min="0"
                                  value={step.delay_days}
                                  onChange={(e) =>
                                    updateStep(
                                      index,
                                      "delay_days",
                                      parseInt(e.target.value) || 0
                                    )
                                  }
                                  className="w-16 px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                />
                                <span className="text-sm text-gray-500">
                                  days
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  max="23"
                                  value={step.delay_hours}
                                  onChange={(e) =>
                                    updateStep(
                                      index,
                                      "delay_hours",
                                      parseInt(e.target.value) || 0
                                    )
                                  }
                                  className="w-16 px-3 py-2 border border-gray-200 rounded-lg text-sm"
                                />
                                <span className="text-sm text-gray-500">
                                  hrs
                                </span>
                              </div>
                              <div className="flex justify-end">
                                {formData.steps.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => removeStep(index)}
                                    className="p-2 text-gray-400 hover:text-red-500"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <input
                              type="text"
                              value={step.subject}
                              onChange={(e) =>
                                updateStep(index, "subject", e.target.value)
                              }
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                              placeholder="Email subject line"
                            />
                            <textarea
                              value={step.html_content}
                              onChange={(e) =>
                                updateStep(
                                  index,
                                  "html_content",
                                  e.target.value
                                )
                              }
                              rows={3}
                              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm font-mono"
                              placeholder="Email content (HTML)"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active Toggle */}
                <div className="flex items-center justify-between py-4 border-t border-gray-100">
                  <div>
                    <p className="font-medium text-gray-900">Active</p>
                    <p className="text-sm text-gray-500">
                      Start enrolling subscribers immediately
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        is_active: !formData.is_active,
                      })
                    }
                    className={`transition ${
                      formData.is_active ? "text-green-500" : "text-gray-300"
                    }`}
                  >
                    {formData.is_active ? (
                      <ToggleRight className="w-10 h-10" />
                    ) : (
                      <ToggleLeft className="w-10 h-10" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <Button variant="outline" onClick={closeModal}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={
                    saving ||
                    !formData.name ||
                    formData.steps.some((s) => !s.subject)
                  }
                  className="bg-us-primary hover:bg-[#a00000]"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  {editingCampaign ? "Update Campaign" : "Create Campaign"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
