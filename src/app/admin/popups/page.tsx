"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Clock,
  MousePointer,
  ScrollText,
  LayoutTemplate,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface MarketingPopup {
  id: string;
  name: string;
  slug: string;
  is_active: boolean;
  target_audience: string;
  trigger_type: string;
  trigger_delay_seconds: number;
  frequency: string;
  position: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export default function AdminPopupsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [popups, setPopups] = useState<MarketingPopup[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

        const popupsRes = await fetch("/api/admin/popups");
        if (popupsRes.ok) {
          const data = await popupsRes.json();
          setPopups(data.popups || []);
        }
      } catch (error) {
        console.error("Error loading data:", error);
      }
      setLoading(false);
    }

    loadData();
  }, []);

  const handleToggleActive = async (popup: MarketingPopup) => {
    setTogglingId(popup.id);
    try {
      const res = await fetch(`/api/admin/popups/${popup.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: !popup.is_active }),
      });

      if (res.ok) {
        setPopups((prev) =>
          prev.map((p) =>
            p.id === popup.id ? { ...p, is_active: !p.is_active } : p
          )
        );
        toast.success(
          `Popup ${!popup.is_active ? "activated" : "deactivated"}`
        );
      } else {
        toast.error("Failed to update popup");
      }
    } catch {
      toast.error("Failed to update popup");
    }
    setTogglingId(null);
  };

  const handleDelete = async (popup: MarketingPopup) => {
    if (!confirm(`Are you sure you want to delete "${popup.name}"?`)) return;

    setDeletingId(popup.id);
    try {
      const res = await fetch(`/api/admin/popups/${popup.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setPopups((prev) => prev.filter((p) => p.id !== popup.id));
        toast.success("Popup deleted");
      } else {
        toast.error("Failed to delete popup");
      }
    } catch {
      toast.error("Failed to delete popup");
    }
    setDeletingId(null);
  };

  const getTriggerIcon = (type: string) => {
    switch (type) {
      case "exit_intent":
        return <MousePointer className="w-4 h-4" />;
      case "scroll_depth":
        return <ScrollText className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getTriggerLabel = (popup: MarketingPopup) => {
    switch (popup.trigger_type) {
      case "exit_intent":
        return "Exit Intent";
      case "scroll_depth":
        return "Scroll Depth";
      default:
        return `${popup.trigger_delay_seconds}s delay`;
    }
  };

  const getAudienceLabel = (audience: string) => {
    switch (audience) {
      case "guests":
        return "Guests Only";
      case "logged_in":
        return "Logged In Users";
      case "first_time":
        return "First-Time Visitors";
      default:
        return "All Visitors";
    }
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
        <AdminHeader
          title="Popup Management"
          subtitle="Create and manage marketing popups for visitor engagement"
        />

        {/* Actions */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-gray-600">
            {popups.length} popup{popups.length !== 1 ? "s" : ""} configured
          </p>
          <Link href="/admin/popups/new">
            <Button className="bg-us-primary hover:bg-purple-600">
              <Plus className="w-4 h-4 mr-2" />
              Create Popup
            </Button>
          </Link>
        </div>

        {/* Popups List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {popups.length === 0 ? (
            <div className="p-12 text-center">
              <LayoutTemplate className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No popups yet
              </h3>
              <p className="text-gray-500 mb-4">
                Create your first popup to engage visitors
              </p>
              <Link href="/admin/popups/new">
                <Button className="bg-us-primary hover:bg-purple-600">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Popup
                </Button>
              </Link>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Popup
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Trigger
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Audience
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase">
                    Position
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {popups.map((popup) => (
                  <tr
                    key={popup.id}
                    className="hover:bg-gray-50/50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={popup.is_active}
                          onCheckedChange={() => handleToggleActive(popup)}
                          disabled={togglingId === popup.id}
                        />
                        {popup.is_active ? (
                          <Eye className="w-4 h-4 text-green-600" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900">
                          {popup.name}
                        </p>
                        <p className="text-sm text-gray-500 truncate max-w-xs">
                          {popup.title}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-600">
                        {getTriggerIcon(popup.trigger_type)}
                        <span className="text-sm">
                          {getTriggerLabel(popup)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {getAudienceLabel(popup.target_audience)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 capitalize">
                        {popup.position.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/popups/${popup.id}`}>
                          <Button variant="ghost" size="sm">
                            <Pencil className="w-4 h-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(popup)}
                          disabled={deletingId === popup.id}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        >
                          {deletingId === popup.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
