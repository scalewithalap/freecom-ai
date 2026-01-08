"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Megaphone,
  Plus,
  Loader2,
  Trash2,
  Pencil,
  Pin,
  Eye,
  EyeOff,
  Send,
  Clock,
  CreditCard,
  Bot,
  User,
  Wrench,
  Bell,
  MessageSquare,
} from "lucide-react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { useDateTime } from "@/hooks/useDateTime";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateTimePicker } from "@/components/ui/datetime-picker";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";

interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: string;
  is_active: boolean;
  is_pinned: boolean;
  target_audience: string;
  link: string | null;
  publish_at: string;
  expires_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface Reply {
  id: string;
  announcement_id: string;
  user_id: string;
  user_email: string;
  user_name: string;
  content: string;
  is_read_by_admin: boolean;
  admin_response: string | null;
  responded_at: string | null;
  responded_by: string | null;
  created_at: string;
  announcement?: {
    id: string;
    title: string;
    category: string;
  };
}

const CATEGORIES = [
  { value: "general", label: "General", icon: Bell },
  { value: "accounts", label: "Accounts", icon: User },
  { value: "ai_tools", label: "AI Tools", icon: Bot },
  { value: "billing", label: "Billing", icon: CreditCard },
  { value: "updates", label: "Updates", icon: Megaphone },
  { value: "maintenance", label: "Maintenance", icon: Wrench },
];

const PRIORITIES = [
  { value: "low", label: "Low", color: "bg-gray-100 text-gray-700" },
  { value: "normal", label: "Normal", color: "bg-blue-100 text-blue-700" },
  { value: "high", label: "High", color: "bg-amber-100 text-amber-700" },
  { value: "urgent", label: "Urgent", color: "bg-red-100 text-red-700" },
];

const AUDIENCES = [
  { value: "all", label: "All Users" },
  { value: "subscribers", label: "Subscribers Only" },
  { value: "premium", label: "Premium Only" },
];

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog state
  const [showDialog, setShowDialog] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<Announcement | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Date formatting hook
  const { formatDate, formatDateTime } = useDateTime();

  // Form state
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "general",
    priority: "normal",
    is_active: true,
    is_pinned: false,
    target_audience: "all",
    link: "",
    publish_at: new Date() as Date | null,
    expires_at: null as Date | null,
  });

  // Replies state
  const [showRepliesDialog, setShowRepliesDialog] = useState(false);
  const [replies, setReplies] = useState<Reply[]>([]);
  const [repliesLoading, setRepliesLoading] = useState(false);
  const [unreadRepliesCount, setUnreadRepliesCount] = useState(0);
  const [selectedAnnouncementForReplies, setSelectedAnnouncementForReplies] =
    useState<Announcement | null>(null);

  // Fetch announcements
  const fetchAnnouncements = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/announcements");
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements || []);
      }
    } catch (error) {
      console.error("Failed to fetch announcements:", error);
      toast.error("Failed to load announcements");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  // Fetch replies
  const fetchReplies = useCallback(async (announcementId?: string) => {
    setRepliesLoading(true);
    try {
      const url = announcementId
        ? `/api/admin/announcements/replies?announcementId=${announcementId}`
        : "/api/admin/announcements/replies";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setReplies(data.replies || []);
        setUnreadRepliesCount(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Failed to fetch replies:", error);
    } finally {
      setRepliesLoading(false);
    }
  }, []);

  // Open replies dialog
  const handleViewReplies = (announcement?: Announcement) => {
    setSelectedAnnouncementForReplies(announcement || null);
    fetchReplies(announcement?.id);
    setShowRepliesDialog(true);
  };

  // Mark reply as read
  const handleMarkReplyRead = async (replyId: string) => {
    try {
      await fetch("/api/admin/announcements/replies", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyId, markAsRead: true }),
      });
      setReplies((prev) =>
        prev.map((r) =>
          r.id === replyId ? { ...r, is_read_by_admin: true } : r
        )
      );
      setUnreadRepliesCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark reply as read:", error);
    }
  };

  // Filter announcements
  const filteredAnnouncements = announcements.filter((a) => {
    const matchesSearch =
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTab = activeTab === "all" || a.category === activeTab;
    return matchesSearch && matchesTab;
  });

  // Open create dialog
  const handleCreate = () => {
    setEditingAnnouncement(null);
    setFormData({
      title: "",
      content: "",
      category: "general",
      priority: "normal",
      is_active: true,
      is_pinned: false,
      target_audience: "all",
      link: "",
      publish_at: new Date(),
      expires_at: null,
    });
    setShowDialog(true);
  };

  // Open edit dialog
  const handleEdit = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    setFormData({
      title: announcement.title,
      content: announcement.content,
      category: announcement.category,
      priority: announcement.priority,
      is_active: announcement.is_active,
      is_pinned: announcement.is_pinned,
      target_audience: announcement.target_audience,
      link: announcement.link || "",
      publish_at: new Date(announcement.publish_at),
      expires_at: announcement.expires_at
        ? new Date(announcement.expires_at)
        : null,
    });
    setShowDialog(true);
  };

  // Submit form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error("Title and content are required");
      return;
    }

    setFormLoading(true);
    try {
      const payload = {
        title: formData.title,
        content: formData.content,
        category: formData.category,
        priority: formData.priority,
        is_active: formData.is_active,
        is_pinned: formData.is_pinned,
        target_audience: formData.target_audience,
        link: formData.link || null,
        publish_at:
          formData.publish_at?.toISOString() || new Date().toISOString(),
        expires_at: formData.expires_at?.toISOString() || null,
      };

      const res = await fetch("/api/admin/announcements", {
        method: editingAnnouncement ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          editingAnnouncement
            ? { id: editingAnnouncement.id, ...payload }
            : payload
        ),
      });

      if (res.ok) {
        toast.success(
          editingAnnouncement ? "Announcement updated" : "Announcement created"
        );
        setShowDialog(false);
        fetchAnnouncements();
      } else {
        const error = await res.json();
        toast.error(error.error || "Failed to save announcement");
      }
    } catch (error) {
      console.error("Error saving announcement:", error);
      toast.error("Failed to save announcement");
    } finally {
      setFormLoading(false);
    }
  };

  // Delete announcement
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;

    try {
      const res = await fetch(`/api/admin/announcements?id=${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("Announcement deleted");
        setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      } else {
        toast.error("Failed to delete announcement");
      }
    } catch (error) {
      console.error("Error deleting announcement:", error);
      toast.error("Failed to delete announcement");
    }
  };

  // Toggle active status
  const handleToggleActive = async (announcement: Announcement) => {
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: announcement.id,
          is_active: !announcement.is_active,
        }),
      });

      if (res.ok) {
        setAnnouncements((prev) =>
          prev.map((a) =>
            a.id === announcement.id ? { ...a, is_active: !a.is_active } : a
          )
        );
        toast.success(
          announcement.is_active
            ? "Announcement hidden"
            : "Announcement published"
        );
      }
    } catch (error) {
      console.error("Error toggling announcement:", error);
      toast.error("Failed to update announcement");
    }
  };

  // Toggle pinned status
  const handleTogglePinned = async (announcement: Announcement) => {
    try {
      const res = await fetch("/api/admin/announcements", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: announcement.id,
          is_pinned: !announcement.is_pinned,
        }),
      });

      if (res.ok) {
        setAnnouncements((prev) =>
          prev.map((a) =>
            a.id === announcement.id ? { ...a, is_pinned: !a.is_pinned } : a
          )
        );
        toast.success(
          announcement.is_pinned
            ? "Announcement unpinned"
            : "Announcement pinned"
        );
      }
    } catch (error) {
      console.error("Error toggling pin:", error);
      toast.error("Failed to update announcement");
    }
  };

  // Get category icon
  const getCategoryIcon = (category: string) => {
    const cat = CATEGORIES.find((c) => c.value === category);
    return cat ? cat.icon : Bell;
  };

  // Get priority badge
  const getPriorityBadge = (priority: string) => {
    const p = PRIORITIES.find((pr) => pr.value === priority);
    return p ? p.color : "bg-gray-100 text-gray-700";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8 transition-all duration-300">
        <AdminHeader
          title="Announcements"
          subtitle="Create and manage announcements for your users"
          showSearch
          searchPlaceholder="Search announcements..."
          searchValue={searchQuery}
          onSearch={setSearchQuery}
        />

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              activeTab === "all"
                ? "bg-zh-primary text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            All ({announcements.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = announcements.filter(
              (a) => a.category === cat.value
            ).length;
            const Icon = cat.icon;
            return (
              <button
                key={cat.value}
                onClick={() => setActiveTab(cat.value)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === cat.value
                    ? "bg-zh-primary text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Icon className="w-4 h-4" />
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Create Button */}
        <div className="flex justify-end gap-3 mb-6">
          <Button
            onClick={handleCreate}
            className="bg-zh-primary hover:bg-[#a00000]"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Announcement
          </Button>
          <Button
            variant="outline"
            onClick={() => handleViewReplies()}
            className="relative"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            View Replies
            {unreadRepliesCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-zh-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                {unreadRepliesCount > 9 ? "9+" : unreadRepliesCount}
              </span>
            )}
          </Button>
        </div>

        {/* Announcements List */}
        <div className="space-y-4">
          {filteredAnnouncements.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
              <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">
                {searchQuery
                  ? "No announcements match your search"
                  : "No announcements yet"}
              </p>
              <Button onClick={handleCreate} variant="outline" className="mt-4">
                <Plus className="w-4 h-4 mr-2" />
                Create New Announcement
              </Button>
            </div>
          ) : (
            filteredAnnouncements.map((announcement) => {
              const CategoryIcon = getCategoryIcon(announcement.category);
              return (
                <div
                  key={announcement.id}
                  className={`bg-white rounded-2xl border p-6 transition-all ${
                    !announcement.is_active
                      ? "border-gray-200 opacity-60"
                      : announcement.is_pinned
                        ? "border-zh-primary shadow-md"
                        : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        announcement.priority === "urgent"
                          ? "bg-red-100"
                          : announcement.priority === "high"
                            ? "bg-amber-100"
                            : "bg-gray-100"
                      }`}
                    >
                      <CategoryIcon
                        className={`w-6 h-6 ${
                          announcement.priority === "urgent"
                            ? "text-red-600"
                            : announcement.priority === "high"
                              ? "text-amber-600"
                              : "text-gray-600"
                        }`}
                      />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {announcement.is_pinned && (
                          <Pin className="w-4 h-4 text-zh-primary" />
                        )}
                        <h3 className="font-semibold text-gray-900 truncate">
                          {announcement.title}
                        </h3>
                      </div>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                        {announcement.content}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 capitalize">
                        <Badge variant="outline">
                          {announcement.category.replace("_", " ")}
                        </Badge>
                        <Badge
                          className={getPriorityBadge(announcement.priority)}
                        >
                          {announcement.priority}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {announcement.target_audience === "all"
                            ? "All Users"
                            : announcement.target_audience}
                        </Badge>
                        {!announcement.is_active && (
                          <Badge variant="secondary">Draft</Badge>
                        )}
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(announcement.created_at)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTogglePinned(announcement)}
                        className={`p-2 rounded-lg transition-colors ${
                          announcement.is_pinned
                            ? "bg-zh-primary/10 text-zh-primary"
                            : "hover:bg-gray-100 text-gray-400"
                        }`}
                        title={announcement.is_pinned ? "Unpin" : "Pin"}
                      >
                        <Pin className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(announcement)}
                        className={`p-2 rounded-lg transition-colors ${
                          announcement.is_active
                            ? "hover:bg-gray-100 text-gray-400"
                            : "bg-amber-100 text-amber-600"
                        }`}
                        title={announcement.is_active ? "Hide" : "Publish"}
                      >
                        {announcement.is_active ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleEdit(announcement)}
                        className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(announcement.id)}
                        className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* Create/Edit Dialog */}
      <Dialog
        open={showDialog}
        onOpenChange={(open) => {
          if (!open) {
            setShowDialog(false);
            setEditingAnnouncement(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAnnouncement
                ? "Edit Announcement"
                : "Create Announcement"}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Title */}
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Announcement title..."
                className="mt-1"
                required
              />
            </div>

            {/* Content */}
            <div>
              <Label htmlFor="content">Content *</Label>
              <Textarea
                id="content"
                value={formData.content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value })
                }
                placeholder="Write your announcement..."
                className="mt-1 min-h-[120px]"
                required
              />
            </div>

            {/* Category & Priority */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) =>
                    setFormData({ ...formData, category: v })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(v) =>
                    setFormData({ ...formData, priority: v })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p.value} value={p.value}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Target Audience */}
              <div>
                <Label>Target Audience</Label>
                <Select
                  value={formData.target_audience}
                  onValueChange={(v) =>
                    setFormData({ ...formData, target_audience: v })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AUDIENCES.map((a) => (
                      <SelectItem key={a.value} value={a.value}>
                        {a.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Link */}
            <div>
              <Label htmlFor="link">Link (Optional)</Label>
              <Input
                id="link"
                value={formData.link}
                onChange={(e) =>
                  setFormData({ ...formData, link: e.target.value })
                }
                placeholder="https://..."
                className="mt-1"
              />
            </div>

            {/* Scheduling */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="publish_at">Publish At</Label>
                <div className="mt-1">
                  <DateTimePicker
                    id="publish_at"
                    value={formData.publish_at}
                    onChange={(date) =>
                      setFormData({ ...formData, publish_at: date })
                    }
                    placeholder="Select publish date..."
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="expires_at">Expires At (Optional)</Label>
                <div className="mt-1">
                  <DateTimePicker
                    id="expires_at"
                    value={formData.expires_at}
                    onChange={(date) =>
                      setFormData({ ...formData, expires_at: date })
                    }
                    placeholder="Select expiry date..."
                    minDate={formData.publish_at || undefined}
                  />
                </div>
              </div>
            </div>

            {/* Toggles */}
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-3">
                <Switch
                  checked={formData.is_active}
                  onCheckedChange={(v) =>
                    setFormData({ ...formData, is_active: v })
                  }
                />
                <Label className="cursor-pointer">Active</Label>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  checked={formData.is_pinned}
                  onCheckedChange={(v) =>
                    setFormData({ ...formData, is_pinned: v })
                  }
                />
                <Label className="cursor-pointer">Pinned</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDialog(false)}
                disabled={formLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-zh-primary hover:bg-[#a00000]"
                disabled={formLoading}
              >
                {formLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    {editingAnnouncement ? "Update" : "Publish"}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Replies Dialog */}
      <Dialog open={showRepliesDialog} onOpenChange={setShowRepliesDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {selectedAnnouncementForReplies
                ? `Replies to "${selectedAnnouncementForReplies.title}"`
                : "All Replies"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto">
            {repliesLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
              </div>
            ) : replies.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                <p className="text-gray-500">No replies yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {replies.map((reply) => (
                  <div
                    key={reply.id}
                    className={`p-4 rounded-xl border ${
                      !reply.is_read_by_admin
                        ? "bg-blue-50/50 border-blue-200"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-gray-900">
                            {reply.user_name || reply.user_email?.split("@")[0]}
                          </span>
                          <span className="text-xs text-gray-400">
                            {reply.user_email}
                          </span>
                          {!reply.is_read_by_admin && (
                            <Badge className="bg-zh-primary text-white text-xs">
                              New
                            </Badge>
                          )}
                        </div>
                        {reply.announcement &&
                          !selectedAnnouncementForReplies && (
                            <p className="text-xs text-gray-500 mb-2">
                              Re: {reply.announcement.title}
                            </p>
                          )}
                        <p className="text-gray-700 whitespace-pre-wrap">
                          {reply.content}
                        </p>
                        <p className="text-xs text-gray-400 mt-2">
                          {formatDateTime(reply.created_at)}
                        </p>

                        {reply.admin_response && (
                          <div className="mt-3 p-3 bg-gray-50 rounded-lg border-l-4 border-zh-primary">
                            <p className="text-xs text-gray-500 mb-1">
                              Admin Response ({reply.responded_by})
                            </p>
                            <p className="text-gray-700">
                              {reply.admin_response}
                            </p>
                          </div>
                        )}
                      </div>

                      {!reply.is_read_by_admin && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleMarkReplyRead(reply.id)}
                          className="shrink-0"
                        >
                          Mark Read
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setShowRepliesDialog(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
