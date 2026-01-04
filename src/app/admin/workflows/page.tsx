"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Zap,
  Plus,
  AlertCircle,
  Loader2,
  Edit,
  Trash2,
  Clock,
  Users,
  ShoppingCart,
  UserMinus,
  Bell,
  X,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface Workflow {
  id: string;
  name: string;
  description: string | null;
  trigger_type: string;
  conditions: {
    days_inactive?: number;
    days_since_churn?: number;
  };
  template_id: string | null;
  email_subject: string | null;
  email_content: string | null;
  delay_hours: number;
  segment_filter: Record<string, unknown>;
  is_active: boolean;
  last_run_at: string | null;
  total_sent: number;
  created_at: string;
}

interface Stats {
  total: number;
  active: number;
  totalSent: number;
  byType: Record<string, number>;
}

const TRIGGER_TYPES = [
  {
    value: "inactivity",
    label: "Inactive Customer",
    icon: Clock,
    color: "text-orange-500",
  },
  {
    value: "win_back",
    label: "Win-back (Churned)",
    icon: UserMinus,
    color: "text-red-500",
  },
  {
    value: "post_purchase",
    label: "Post Purchase",
    icon: ShoppingCart,
    color: "text-green-500",
  },
  {
    value: "cart_abandoned",
    label: "Cart Abandoned",
    icon: ShoppingCart,
    color: "text-yellow-500",
  },
  {
    value: "subscription_cancelled",
    label: "Subscription Cancelled",
    icon: UserMinus,
    color: "text-purple-500",
  },
  {
    value: "new_subscriber",
    label: "New Subscriber",
    icon: Users,
    color: "text-blue-500",
  },
];

export default function AdminWorkflowsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingWorkflow, setEditingWorkflow] = useState<Workflow | null>(null);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    trigger_type: "inactivity",
    days_inactive: 30,
    days_since_churn: 90,
    email_subject: "",
    email_content: "",
    delay_hours: 0,
    is_active: true,
  });

  useEffect(() => {
    fetchWorkflows();
  }, []);

  async function fetchWorkflows() {
    try {
      const res = await fetch("/api/admin/workflows");
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data.workflows || []);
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
      const conditions: Record<string, number> = {};
      if (formData.trigger_type === "inactivity") {
        conditions.days_inactive = formData.days_inactive;
      } else if (formData.trigger_type === "win_back") {
        conditions.days_since_churn = formData.days_since_churn;
      }

      const payload = {
        ...(editingWorkflow ? { id: editingWorkflow.id } : {}),
        name: formData.name,
        description: formData.description,
        trigger_type: formData.trigger_type,
        conditions,
        email_subject: formData.email_subject,
        email_content: formData.email_content,
        delay_hours: formData.delay_hours,
        is_active: formData.is_active,
      };

      const res = await fetch("/api/admin/workflows", {
        method: editingWorkflow ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        fetchWorkflows();
        closeModal();
      }
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(workflow: Workflow) {
    setToggling(workflow.id);
    try {
      const res = await fetch("/api/admin/workflows", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: workflow.id,
          is_active: !workflow.is_active,
        }),
      });

      if (res.ok) {
        fetchWorkflows();
      }
    } catch (err) {
      console.error("Toggle error:", err);
    } finally {
      setToggling(null);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this workflow?")) return;

    try {
      const res = await fetch(`/api/admin/workflows?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchWorkflows();
      }
    } catch (err) {
      console.error("Delete error:", err);
    }
  }

  function openCreateModal() {
    setEditingWorkflow(null);
    setFormData({
      name: "",
      description: "",
      trigger_type: "inactivity",
      days_inactive: 30,
      days_since_churn: 90,
      email_subject: "",
      email_content: "",
      delay_hours: 0,
      is_active: true,
    });
    setShowModal(true);
  }

  function openEditModal(workflow: Workflow) {
    setEditingWorkflow(workflow);
    setFormData({
      name: workflow.name,
      description: workflow.description || "",
      trigger_type: workflow.trigger_type,
      days_inactive: workflow.conditions?.days_inactive || 30,
      days_since_churn: workflow.conditions?.days_since_churn || 90,
      email_subject: workflow.email_subject || "",
      email_content: workflow.email_content || "",
      delay_hours: workflow.delay_hours,
      is_active: workflow.is_active,
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingWorkflow(null);
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getTriggerInfo = (type: string) => {
    return TRIGGER_TYPES.find((t) => t.value === type) || TRIGGER_TYPES[0];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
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
            <Button className="bg-[#CB0000] hover:bg-purple-600 text-white">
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
          title="Email Workflows"
          subtitle="Automate email sending based on customer behavior"
          actions={
            <Button
              onClick={openCreateModal}
              className="bg-[#CB0000] hover:bg-[#a00000]"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Workflow
            </Button>
          }
        />

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Total Workflows</p>
              <p className="font-heading text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Active</p>
              <p className="font-heading text-2xl font-bold text-green-600">
                {stats.active}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Total Emails Sent</p>
              <p className="font-heading text-2xl font-bold text-blue-600">
                {stats.totalSent}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Win-back Emails</p>
              <p className="font-heading text-2xl font-bold text-purple-600">
                {stats.byType?.win_back || 0}
              </p>
            </div>
          </div>
        )}

        {/* Workflows Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {workflows.length === 0 ? (
            <div className="col-span-2 bg-white rounded-2xl p-12 shadow-sm border border-gray-100 text-center">
              <Zap className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-gray-500">
                No workflows yet. Create your first automation!
              </p>
            </div>
          ) : (
            workflows.map((workflow) => {
              const triggerInfo = getTriggerInfo(workflow.trigger_type);
              const TriggerIcon = triggerInfo.icon;

              return (
                <div
                  key={workflow.id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center ${triggerInfo.color}`}
                        >
                          <TriggerIcon className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">
                            {workflow.name}
                          </h3>
                          <p className="text-sm text-gray-500">
                            {triggerInfo.label}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggle(workflow)}
                        disabled={toggling === workflow.id}
                        className={`transition ${
                          workflow.is_active
                            ? "text-green-500"
                            : "text-gray-300"
                        }`}
                      >
                        {toggling === workflow.id ? (
                          <Loader2 className="w-6 h-6 animate-spin" />
                        ) : workflow.is_active ? (
                          <ToggleRight className="w-8 h-8" />
                        ) : (
                          <ToggleLeft className="w-8 h-8" />
                        )}
                      </button>
                    </div>

                    {workflow.description && (
                      <p className="text-sm text-gray-600 mb-4">
                        {workflow.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {workflow.delay_hours}h delay
                      </span>
                      <span className="flex items-center gap-1">
                        <Bell className="w-4 h-4" />
                        {workflow.total_sent} sent
                      </span>
                    </div>

                    {workflow.email_subject && (
                      <div className="bg-gray-50 rounded-lg p-3 mb-4">
                        <p className="text-xs text-gray-500 mb-1">Subject:</p>
                        <p className="text-sm font-medium text-gray-700 truncate">
                          {workflow.email_subject}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <span className="text-xs text-gray-400">
                        {workflow.last_run_at
                          ? `Last run: ${formatDate(workflow.last_run_at)}`
                          : `Created: ${formatDate(workflow.created_at)}`}
                      </span>
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEditModal(workflow)}
                          className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(workflow.id)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Create/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold">
                  {editingWorkflow ? "Edit Workflow" : "New Workflow"}
                </h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Workflow Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                    placeholder="e.g., Re-engage Inactive Customers"
                  />
                </div>

                {/* Trigger Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Trigger Type
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {TRIGGER_TYPES.map((type) => {
                      const Icon = type.icon;
                      return (
                        <button
                          key={type.value}
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              trigger_type: type.value,
                            })
                          }
                          className={`flex items-center gap-3 p-3 rounded-lg border text-left transition ${
                            formData.trigger_type === type.value
                              ? "border-[#CB0000] bg-red-50"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <Icon className={`w-5 h-5 ${type.color}`} />
                          <span className="text-sm font-medium">
                            {type.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Conditions */}
                {formData.trigger_type === "inactivity" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Days Inactive
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.days_inactive}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          days_inactive: parseInt(e.target.value) || 30,
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    />
                  </div>
                )}

                {formData.trigger_type === "win_back" && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Days Since Churn
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.days_since_churn}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          days_since_churn: parseInt(e.target.value) || 90,
                        })
                      }
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    />
                  </div>
                )}

                {/* Delay */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Delay Before Sending (hours)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formData.delay_hours}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        delay_hours: parseInt(e.target.value) || 0,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                  />
                </div>

                {/* Email Subject */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    value={formData.email_subject}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email_subject: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg"
                    placeholder="e.g., We miss you! 💝"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                    <span className="text-gray-400 font-normal ml-1">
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
                    placeholder="Internal notes about this workflow"
                  />
                </div>

                {/* Active Toggle */}
                <div className="flex items-center justify-between py-4 border-t border-gray-100">
                  <div>
                    <p className="font-medium text-gray-900">Active</p>
                    <p className="text-sm text-gray-500">
                      Enable this workflow to run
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
                  disabled={saving || !formData.name}
                  className="bg-[#CB0000] hover:bg-[#a00000]"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  {editingWorkflow ? "Update Workflow" : "Create Workflow"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
