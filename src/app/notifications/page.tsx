"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  Loader2,
  Megaphone,
  ShoppingBag,
  MessageSquare,
  Gift,
  AlertCircle,
  Download,
  Users,
  CreditCard,
  Bot,
  User,
  Wrench,
  Pin,
  Send,
  Filter,
  Trash2,
  ArrowLeft,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageHeader } from "@/components/layout/PageHeader";
import { useDateTime } from "@/hooks/useDateTime";
import { toast } from "sonner";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: string;
  is_pinned: boolean;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

type FilterType = "all" | "announcements" | "order_updates" | "system";
type CombinedItem =
  | (Notification & { itemType: "notification" })
  | (Announcement & { itemType: "announcement" });

const NotificationIcon = ({ type }: { type: string }) => {
  const iconClass = "w-5 h-5";
  switch (type) {
    case "order_update":
      return <ShoppingBag className={`${iconClass} text-blue-500`} />;
    case "review_reply":
      return <MessageSquare className={`${iconClass} text-purple-500`} />;
    case "promo":
      return <Gift className={`${iconClass} text-green-500`} />;
    case "download_ready":
      return <Download className={`${iconClass} text-zh-primary`} />;
    case "referral":
      return <Users className={`${iconClass} text-orange-500`} />;
    default:
      return <AlertCircle className={`${iconClass} text-gray-500`} />;
  }
};

const AnnouncementIcon = ({ category }: { category: string }) => {
  const iconClass = "w-5 h-5";
  switch (category) {
    case "accounts":
      return <User className={`${iconClass} text-blue-500`} />;
    case "ai_tools":
      return <Bot className={`${iconClass} text-purple-500`} />;
    case "billing":
      return <CreditCard className={`${iconClass} text-green-500`} />;
    case "updates":
      return <Megaphone className={`${iconClass} text-zh-primary`} />;
    case "maintenance":
      return <Wrench className={`${iconClass} text-amber-500`} />;
    default:
      return <Bell className={`${iconClass} text-gray-500`} />;
  }
};

export default function NotificationsPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");

  // Reply state
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replyAnnouncement, setReplyAnnouncement] =
    useState<Announcement | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  // Fetch all data
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [notifRes, announceRes] = await Promise.all([
        user ? fetch("/api/notifications?limit=50") : Promise.resolve(null),
        fetch("/api/announcements?limit=50"),
      ]);

      if (notifRes?.ok) {
        const data = await notifRes.json();
        setNotifications(data.notifications || []);
      }

      if (announceRes.ok) {
        const data = await announceRes.json();
        setAnnouncements(data.announcements || []);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      toast.error("Failed to load notifications");
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isLoaded) {
      fetchData();
    }
  }, [isLoaded, fetchData]);

  // Mark all as read
  const handleMarkAllRead = async () => {
    if (!user) return;
    try {
      await Promise.all([
        fetch("/api/notifications", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markAll: true }),
        }),
        fetch("/api/announcements", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ markAll: true }),
        }),
      ]);

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setAnnouncements((prev) => prev.map((a) => ({ ...a, is_read: true })));
      toast.success("All marked as read");
    } catch (error) {
      console.error("Failed to mark as read:", error);
      toast.error("Failed to mark as read");
    }
  };

  // Mark single item as read
  const handleMarkRead = async (item: CombinedItem) => {
    if (!user) return;
    try {
      if (item.itemType === "announcement") {
        await fetch("/api/announcements", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ announcementId: item.id }),
        });
        setAnnouncements((prev) =>
          prev.map((a) => (a.id === item.id ? { ...a, is_read: true } : a))
        );
      } else {
        await fetch("/api/notifications", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notificationIds: [item.id] }),
        });
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
        );
      }
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  // Delete notification
  const handleDelete = async (item: CombinedItem) => {
    if (!user || item.itemType !== "notification") return;
    try {
      const res = await fetch(`/api/notifications?id=${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== item.id));
        toast.success("Notification deleted");
      }
    } catch (error) {
      console.error("Failed to delete:", error);
      toast.error("Failed to delete");
    }
  };

  // Open reply modal
  const handleOpenReply = (announcement: Announcement) => {
    setReplyAnnouncement(announcement);
    setReplyContent("");
    setShowReplyModal(true);
  };

  // Submit reply
  const handleSubmitReply = async () => {
    if (!replyAnnouncement || !replyContent.trim()) return;
    setReplyLoading(true);
    try {
      const res = await fetch(
        `/api/announcements/${replyAnnouncement.id}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: replyContent.trim() }),
        }
      );

      if (res.ok) {
        toast.success("Reply sent successfully");
        setShowReplyModal(false);
        // Mark as read
        handleMarkRead({ ...replyAnnouncement, itemType: "announcement" });
      } else {
        toast.error("Failed to send reply");
      }
    } catch (error) {
      console.error("Failed to submit reply:", error);
      toast.error("Failed to send reply");
    } finally {
      setReplyLoading(false);
    }
  };

  // Use the global date formatting hook
  const { formatDateTime: formatDateTimeHook } = useDateTime();

  // Format date with relative time for recent items
  const formatDateDisplay = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return `Today at ${formatDateTimeHook(date).split(",").pop()?.trim() || ""}`;
    } else if (diffDays === 1) {
      return `Yesterday at ${formatDateTimeHook(date).split(",").pop()?.trim() || ""}`;
    }
    return formatDateTimeHook(date);
  };

  // Get filtered items
  const getFilteredItems = (): CombinedItem[] => {
    const announcementItems: CombinedItem[] = announcements.map((a) => ({
      ...a,
      itemType: "announcement" as const,
    }));
    const notificationItems: CombinedItem[] = notifications.map((n) => ({
      ...n,
      itemType: "notification" as const,
    }));

    let items: CombinedItem[];
    switch (activeFilter) {
      case "announcements":
        items = announcementItems;
        break;
      case "order_updates":
        items = notificationItems.filter(
          (n) =>
            (n as Notification).type === "order_update" ||
            (n as Notification).type === "download_ready"
        );
        break;
      case "system":
        items = notificationItems.filter(
          (n) =>
            (n as Notification).type === "system" ||
            (n as Notification).type === "promo"
        );
        break;
      default:
        items = [...announcementItems, ...notificationItems];
    }

    // Sort: pinned announcements first, then by date
    return items.sort((a, b) => {
      const aIsPinned =
        a.itemType === "announcement" &&
        (a as Announcement & { itemType: "announcement" }).is_pinned;
      const bIsPinned =
        b.itemType === "announcement" &&
        (b as Announcement & { itemType: "announcement" }).is_pinned;
      if (aIsPinned && !bIsPinned) return -1;
      if (!aIsPinned && bIsPinned) return 1;
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  };

  const filteredItems = getFilteredItems();
  const unreadCount = filteredItems.filter((i) => !i.is_read).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-linear-to-b from-rose-50 to-white flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
      </div>
    );
  }

  return (
    <>
      <Header />
      <main className="min-h-screen pt-24 pb-20 glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Header */}
          <PageHeader
            icon={Bell}
            title="Your"
            gradientTitle="Notifications"
            subtitle={
              unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                : "All caught up!"
            }
          >
            <div className="flex items-center gap-3 mt-4 md:mt-0 md:justify-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
                className="rounded-full"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              {user && unreadCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleMarkAllRead}
                  className="rounded-xl"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Mark all as read
                </Button>
              )}
            </div>
          </PageHeader>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2 mb-6">
            {(
              [
                { value: "all", label: "All" },
                { value: "announcements", label: "Announcements" },
                { value: "order_updates", label: "Order Updates" },
                { value: "system", label: "System" },
              ] as { value: FilterType; label: string }[]
            ).map((filter) => (
              <button
                key={filter.value}
                onClick={() => setActiveFilter(filter.value)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  activeFilter === filter.value
                    ? "bg-zh-primary text-white"
                    : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                <Filter className="w-4 h-4 inline mr-2" />
                {filter.label}
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="space-y-4">
            {filteredItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                <Bell className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No notifications
                </h3>
                <p className="text-gray-500">
                  When you receive notifications, they'll show up here.
                </p>
                <Button
                  variant="outline"
                  className="mt-4"
                  onClick={() => router.push("/shop")}
                >
                  Browse Products
                </Button>
              </div>
            ) : (
              filteredItems.map((item) => (
                <div
                  key={`${item.itemType}-${item.id}`}
                  className={`bg-white rounded-2xl border p-6 transition-all hover:shadow-md ${
                    !item.is_read
                      ? "border-zh-primary/20 shadow-sm"
                      : "border-gray-100"
                  }`}
                >
                  <div className="flex gap-4">
                    {/* Icon */}
                    <div
                      className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                        !item.is_read ? "bg-zh-primary/10" : "bg-gray-100"
                      }`}
                    >
                      {item.itemType === "announcement" ? (
                        <AnnouncementIcon
                          category={(item as Announcement).category}
                        />
                      ) : (
                        <NotificationIcon type={(item as Notification).type} />
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3 mb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.itemType === "announcement" &&
                            (item as Announcement).is_pinned && (
                              <Pin className="w-4 h-4 text-zh-primary" />
                            )}
                          <h3
                            className={`font-semibold ${
                              !item.is_read ? "text-gray-900" : "text-gray-700"
                            }`}
                          >
                            {item.title}
                          </h3>
                          {!item.is_read && (
                            <Badge className="bg-zh-primary text-white text-xs">
                              New
                            </Badge>
                          )}
                          {item.itemType === "announcement" && (
                            <Badge
                              variant="outline"
                              className="capitalize text-xs"
                            >
                              {(item as Announcement).category.replace(
                                "_",
                                " "
                              )}
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap">
                          {formatDateDisplay(item.created_at)}
                        </span>
                      </div>

                      <p className="text-gray-600 mb-4">
                        {item.itemType === "announcement"
                          ? (item as Announcement).content
                          : (item as Notification).message}
                      </p>

                      {/* Actions */}
                      <div className="flex items-center gap-3">
                        {!item.is_read && user && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMarkRead(item)}
                            className="text-gray-500 hover:text-gray-700 h-8"
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Mark as read
                          </Button>
                        )}
                        {item.itemType === "announcement" && user && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleOpenReply(item as Announcement)
                            }
                            className="text-purple-600 hover:text-purple-700 h-8"
                          >
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Reply
                          </Button>
                        )}
                        {item.link && (
                          <Link href={item.link}>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleMarkRead(item)}
                              className="text-zh-primary hover:text-[#a00000] h-8"
                            >
                              View Details →
                            </Button>
                          </Link>
                        )}
                        {item.itemType === "notification" && user && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(item)}
                            className="text-gray-400 hover:text-red-500 h-8 ml-auto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Reply Modal */}
        <Dialog open={showReplyModal} onOpenChange={setShowReplyModal}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Reply to Announcement</DialogTitle>
            </DialogHeader>
            {replyAnnouncement && (
              <div className="space-y-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium text-sm">
                    {replyAnnouncement.title}
                  </p>
                  <p className="text-sm text-gray-600 mt-1 line-clamp-3">
                    {replyAnnouncement.content}
                  </p>
                </div>
                <Textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="Write your reply..."
                  className="min-h-[120px]"
                />
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowReplyModal(false)}
                disabled={replyLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitReply}
                disabled={replyLoading || !replyContent.trim()}
                className="bg-zh-primary hover:bg-[#a00000]"
              >
                {replyLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Send Reply
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
      <Footer />
    </>
  );
}
