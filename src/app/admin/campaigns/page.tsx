"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Mail,
  Plus,
  Send,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  Edit,
  Trash2,
  BarChart3,
  TestTube,
  FlaskConical,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  preview_text: string | null;
  html_content: string | null;
  template_id: string | null;
  status: string;
  campaign_type: string;
  segment_filter: { tags?: string[] };
  scheduled_at: string | null;
  sent_at: string | null;
  total_recipients: number;
  sent_count: number;
  open_count: number;
  click_count: number;
  unsubscribe_count: number;
  created_at: string;
  variants?: CampaignVariant[];
}

interface CampaignVariant {
  id: string;
  campaign_id: string;
  variant_name: string;
  subject: string | null;
  allocation_percent: number;
  is_winner: boolean;
  sent_count: number;
  open_count: number;
  click_count: number;
}

interface Stats {
  total: number;
  draft: number;
  scheduled: number;
  sent: number;
  sending: number;
}

export default function AdminCampaignsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [testEmailModal, setTestEmailModal] = useState<string | null>(null);
  const [testEmails, setTestEmails] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    subject: "",
    preview_text: "",
    html_content: "",
    campaign_type: "one-time",
    segment_tags: [] as string[],
    scheduled_at: "",
    variants: [
      { variant_name: "A", subject: "", allocation_percent: 50 },
      { variant_name: "B", subject: "", allocation_percent: 50 },
    ],
  });

  useEffect(() => {
    fetchCampaigns();
  }, []);

  async function fetchCampaigns() {
    try {
      const res = await fetch("/api/admin/campaigns");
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
        subject: formData.subject,
        preview_text: formData.preview_text,
        html_content: formData.html_content,
        campaign_type: formData.campaign_type,
        segment_filter: { tags: formData.segment_tags },
        scheduled_at: formData.scheduled_at || null,
        ...(formData.campaign_type === "ab-test"
          ? { variants: formData.variants }
          : {}),
      };

      const res = await fetch("/api/admin/campaigns", {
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

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this campaign?")) return;

    try {
      const res = await fetch(`/api/admin/campaigns?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchCampaigns();
      }
    } catch (err) {
      console.error("Delete error:", err);
    }
  }

  async function handleSend(id: string) {
    if (!confirm("Are you sure you want to send this campaign now?")) return;

    setSending(id);
    try {
      const res = await fetch(`/api/admin/campaigns/${id}/send`, {
        method: "POST",
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Campaign sent to ${data.sent} recipients!`);
        fetchCampaigns();
      } else {
        const error = await res.json();
        alert(`Error: ${error.error}`);
      }
    } catch (err) {
      console.error("Send error:", err);
      alert("Failed to send campaign");
    } finally {
      setSending(null);
    }
  }

  async function handleSendTest() {
    if (!testEmailModal || !testEmails.trim()) return;

    setSendingTest(true);
    try {
      const emails = testEmails.split(",").map((e) => e.trim());
      const res = await fetch(`/api/admin/campaigns/${testEmailModal}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ test_emails: emails }),
      });

      if (res.ok) {
        const data = await res.json();
        alert(`Test emails sent: ${data.sent}/${data.total}`);
        setTestEmailModal(null);
        setTestEmails("");
      } else {
        const error = await res.json();
        alert(`Error: ${error.error}`);
      }
    } catch (err) {
      console.error("Test send error:", err);
    } finally {
      setSendingTest(false);
    }
  }

  function openCreateModal() {
    setEditingCampaign(null);
    setFormData({
      name: "",
      subject: "",
      preview_text: "",
      html_content: "",
      campaign_type: "one-time",
      segment_tags: [],
      scheduled_at: "",
      variants: [
        { variant_name: "A", subject: "", allocation_percent: 50 },
        { variant_name: "B", subject: "", allocation_percent: 50 },
      ],
    });
    setShowModal(true);
  }

  function openEditModal(campaign: Campaign) {
    setEditingCampaign(campaign);
    setFormData({
      name: campaign.name,
      subject: campaign.subject,
      preview_text: campaign.preview_text || "",
      html_content: campaign.html_content || "",
      campaign_type: campaign.campaign_type,
      segment_tags: campaign.segment_filter?.tags || [],
      scheduled_at: campaign.scheduled_at
        ? new Date(campaign.scheduled_at).toISOString().slice(0, 16)
        : "",
      variants: campaign.variants?.map((v) => ({
        variant_name: v.variant_name,
        subject: v.subject || "",
        allocation_percent: v.allocation_percent,
      })) || [
        { variant_name: "A", subject: "", allocation_percent: 50 },
        { variant_name: "B", subject: "", allocation_percent: 50 },
      ],
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingCampaign(null);
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<
      string,
      { bg: string; text: string; icon: React.ReactNode }
    > = {
      draft: {
        bg: "bg-[#FAFAFA]",
        text: "text-gray-700",
        icon: <Edit className="w-3 h-3" />,
      },
      scheduled: {
        bg: "bg-blue-100",
        text: "text-blue-700",
        icon: <Clock className="w-3 h-3" />,
      },
      sending: {
        bg: "bg-yellow-100",
        text: "text-yellow-700",
        icon: <Loader2 className="w-3 h-3 animate-spin" />,
      },
      sent: {
        bg: "bg-green-100",
        text: "text-green-700",
        icon: <CheckCircle className="w-3 h-3" />,
      },
      paused: {
        bg: "bg-orange-100",
        text: "text-orange-700",
        icon: <AlertCircle className="w-3 h-3" />,
      },
    };
    const style = styles[status] || styles.draft;
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${style.bg} ${style.text}`}
      >
        {style.icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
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
          title="Email Campaigns"
          subtitle="Create and manage email marketing campaigns"
          actions={
            <Button
              onClick={openCreateModal}
              className="bg-[#CB0000] hover:bg-[#a00000]"
            >
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
          }
        />

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Total Campaigns</p>
              <p className="font-heading text-2xl font-bold">{stats.total}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Drafts</p>
              <p className="font-heading text-2xl font-bold text-gray-600">
                {stats.draft}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Scheduled</p>
              <p className="font-heading text-2xl font-bold text-blue-600">
                {stats.scheduled}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Sending</p>
              <p className="font-heading text-2xl font-bold text-yellow-600">
                {stats.sending}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Sent</p>
              <p className="font-heading text-2xl font-bold text-green-600">
                {stats.sent}
              </p>
            </div>
          </div>
        )}

        {/* Campaigns Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Campaign
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Type
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Status
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Performance
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Date
                  </th>
                  <th className="text-right py-3 px-6 text-sm font-semibold text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-gray-500">
                      <Mail className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No campaigns yet. Create your first campaign!</p>
                    </td>
                  </tr>
                ) : (
                  campaigns.map((campaign) => (
                    <tr key={campaign.id} className="hover:bg-gray-50">
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-medium text-gray-900">
                            {campaign.name}
                          </p>
                          <p className="text-sm text-gray-500 truncate max-w-xs">
                            {campaign.subject}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1 text-sm">
                          {campaign.campaign_type === "ab-test" ? (
                            <>
                              <FlaskConical className="w-4 h-4 text-purple-500" />
                              A/B Test
                            </>
                          ) : (
                            <>
                              <Mail className="w-4 h-4 text-gray-500" />
                              One-time
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        {getStatusBadge(campaign.status)}
                      </td>
                      <td className="py-4 px-6">
                        {campaign.status === "sent" ? (
                          <div className="text-sm">
                            <p className="text-gray-900">
                              <span className="font-medium">
                                {campaign.sent_count}
                              </span>{" "}
                              sent
                            </p>
                            <p className="text-gray-500">
                              {campaign.sent_count > 0
                                ? `${((campaign.open_count / campaign.sent_count) * 100).toFixed(1)}% opens`
                                : "—"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-sm text-gray-500">
                        {campaign.sent_at
                          ? formatDate(campaign.sent_at)
                          : campaign.scheduled_at
                            ? `Scheduled: ${formatDate(campaign.scheduled_at)}`
                            : formatDate(campaign.created_at)}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center justify-end gap-2">
                          {campaign.status === "draft" && (
                            <>
                              <button
                                onClick={() => setTestEmailModal(campaign.id)}
                                className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                                title="Send Test"
                              >
                                <TestTube className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => openEditModal(campaign)}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleSend(campaign.id)}
                                disabled={sending === campaign.id}
                                className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg disabled:opacity-50"
                                title="Send Now"
                              >
                                {sending === campaign.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Send className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                onClick={() => handleDelete(campaign.id)}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {campaign.status === "sent" && (
                            <Link
                              href={`/admin/campaigns/${campaign.id}`}
                              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="View Analytics"
                            >
                              <BarChart3 className="w-4 h-4" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create/Edit Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold">
                  {editingCampaign ? "Edit Campaign" : "Create Campaign"}
                </h2>
                <button
                  onClick={closeModal}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Campaign Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Campaign Type
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="campaign_type"
                        value="one-time"
                        checked={formData.campaign_type === "one-time"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            campaign_type: e.target.value,
                          })
                        }
                        className="text-[#CB0000]"
                      />
                      <span>One-time</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="campaign_type"
                        value="ab-test"
                        checked={formData.campaign_type === "ab-test"}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            campaign_type: e.target.value,
                          })
                        }
                        className="text-[#CB0000]"
                      />
                      <span className="flex items-center gap-1">
                        <FlaskConical className="w-4 h-4" />
                        A/B Test
                      </span>
                    </label>
                  </div>
                </div>

                {/* Name */}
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
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                    placeholder="e.g., Black Friday Sale"
                  />
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({ ...formData, subject: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                    placeholder="e.g., 🎉 50% OFF Everything!"
                  />
                </div>

                {/* A/B Test Variants */}
                {formData.campaign_type === "ab-test" && (
                  <div className="bg-purple-50 rounded-lg p-4 space-y-4">
                    <div className="flex items-center gap-2 text-purple-700">
                      <FlaskConical className="w-5 h-5" />
                      <span className="font-medium">A/B Test Variants</span>
                    </div>
                    {formData.variants.map((variant, index) => (
                      <div key={index} className="flex gap-4">
                        <div className="flex-1">
                          <label className="block text-xs text-gray-600 mb-1">
                            Variant {variant.variant_name} Subject
                          </label>
                          <input
                            type="text"
                            value={variant.subject}
                            onChange={(e) => {
                              const newVariants = [...formData.variants];
                              newVariants[index].subject = e.target.value;
                              setFormData({
                                ...formData,
                                variants: newVariants,
                              });
                            }}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                            placeholder={`Subject for variant ${variant.variant_name}`}
                          />
                        </div>
                        <div className="w-24">
                          <label className="block text-xs text-gray-600 mb-1">
                            Allocation %
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={variant.allocation_percent}
                            onChange={(e) => {
                              const newVariants = [...formData.variants];
                              newVariants[index].allocation_percent =
                                parseInt(e.target.value) || 0;
                              setFormData({
                                ...formData,
                                variants: newVariants,
                              });
                            }}
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Preview Text */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preview Text
                    <span className="text-gray-400 font-normal ml-1">
                      (optional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={formData.preview_text}
                    onChange={(e) =>
                      setFormData({ ...formData, preview_text: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                    placeholder="Text shown in email preview"
                  />
                </div>

                {/* Segment */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Target Segment
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {["vip", "repeat", "new", "at-risk"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          const tags = formData.segment_tags.includes(tag)
                            ? formData.segment_tags.filter((t) => t !== tag)
                            : [...formData.segment_tags, tag];
                          setFormData({ ...formData, segment_tags: tags });
                        }}
                        className={`px-3 py-1.5 rounded-full text-sm font-medium transition ${
                          formData.segment_tags.includes(tag)
                            ? "bg-[#CB0000] text-white"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {tag.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  {formData.segment_tags.length === 0 && (
                    <p className="text-sm text-gray-500 mt-1">
                      No segment selected = send to all subscribers
                    </p>
                  )}
                </div>

                {/* Email Content */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Content (HTML)
                  </label>
                  <textarea
                    value={formData.html_content}
                    onChange={(e) =>
                      setFormData({ ...formData, html_content: e.target.value })
                    }
                    rows={8}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                    placeholder="<html>...</html>"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Use {"{{first_name}}"} for personalization
                  </p>
                </div>

                {/* Schedule */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Schedule Send
                    <span className="text-gray-400 font-normal ml-1">
                      (optional)
                    </span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.scheduled_at}
                    onChange={(e) =>
                      setFormData({ ...formData, scheduled_at: e.target.value })
                    }
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                  />
                </div>
              </div>

              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <Button variant="outline" onClick={closeModal}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={saving || !formData.name || !formData.subject}
                  className="bg-[#CB0000] hover:bg-[#a00000]"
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

        {/* Test Email Modal */}
        {testEmailModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl max-w-md w-full">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h2 className="font-heading text-xl font-bold">
                  Send Test Email
                </h2>
                <button
                  onClick={() => {
                    setTestEmailModal(null);
                    setTestEmails("");
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Test Email Addresses
                </label>
                <input
                  type="text"
                  value={testEmails}
                  onChange={(e) => setTestEmails(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000]"
                  placeholder="email1@example.com, email2@example.com"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Separate multiple emails with commas (max 5)
                </p>
              </div>

              <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setTestEmailModal(null);
                    setTestEmails("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSendTest}
                  disabled={sendingTest || !testEmails.trim()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {sendingTest ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <TestTube className="w-4 h-4 mr-2" />
                  )}
                  Send Test
                </Button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
