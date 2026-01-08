"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  Bell,
  Check,
  ShoppingBag,
  MessageSquare,
  Gift,
  AlertCircle,
  Download,
  Users,
  Loader2,
  Megaphone,
  Send,
  CreditCard,
  Bot,
  User,
  Wrench,
  Pin,
  CheckCircle,
  MessageCircle,
} from "lucide-react";
import { useDateTime } from "@/hooks/useDateTime";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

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

interface SupportConversation {
  id: string;
  subject: string;
  status: string;
  unreadCount: number;
  lastMessage?: { content: string; sender_type: string; sender_name: string };
  last_message_at: string;
}

type FilterType = "announcements" | "messages";

const NotificationIcon = ({ type }: { type: string }) => {
  const iconClass = "w-4 h-4";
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
  const iconClass = "w-4 h-4";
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

export interface NotificationBellProps {
  position?: "bottom-right" | "top-left" | "top-right";
  badgePosition?: "default" | "sidebar";
}

export function NotificationBell({
  position = "bottom-right",
  badgePosition = "default",
}: NotificationBellProps) {
  const { user, isLoaded } = useUser();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadAnnouncements, setUnreadAnnouncements] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>("announcements");
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Reply state
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replyAnnouncement, setReplyAnnouncement] =
    useState<Announcement | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  // Support chat state
  const [supportUnread, setSupportUnread] = useState(0);
  const [hasSupport, setHasSupport] = useState(false);
  const [supportConversations, setSupportConversations] = useState<
    SupportConversation[]
  >([]);
  const [supportConversationIds, setSupportConversationIds] = useState<
    string[]
  >([]);

  // Fetch support conversations (for unread count and list)
  const fetchSupportChats = async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/customer/chat");
      if (res.ok) {
        const data = await res.json();
        const conversations = data.conversations || [];
        setSupportUnread(data.unreadCount || 0);
        setHasSupport(conversations.length > 0);
        setSupportConversations(conversations);
        // Store conversation IDs with unread messages
        const unreadConvIds = conversations
          .filter((c: { unreadCount: number }) => c.unreadCount > 0)
          .map((c: { id: string }) => c.id);
        setSupportConversationIds(unreadConvIds);
      }
    } catch (error) {
      console.error("Failed to fetch support chats:", error);
    }
  };

  // Fetch notifications
  const fetchNotifications = async () => {
    if (!user) return;

    try {
      const res = await fetch("/api/notifications?limit=10");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadNotifications(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  // Fetch announcements
  const fetchAnnouncements = async () => {
    try {
      const res = await fetch("/api/announcements?limit=10");
      if (res.ok) {
        const data = await res.json();
        setAnnouncements(data.announcements || []);
        setUnreadAnnouncements(data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Failed to fetch announcements:", error);
    }
  };

  // Initial fetch and polling
  useEffect(() => {
    if (isLoaded) {
      fetchAnnouncements(); // Announcements visible to all
      if (user) {
        fetchNotifications();
        fetchSupportChats();
      }
      // Poll every 60 seconds
      const interval = setInterval(() => {
        fetchAnnouncements();
        if (user) {
          fetchNotifications();
          fetchSupportChats();
        }
      }, 60000);
      return () => clearInterval(interval);
    }
  }, [isLoaded, user]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Mark notifications
      await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });

      // Mark announcements
      await fetch("/api/announcements", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });

      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setAnnouncements((prev) => prev.map((a) => ({ ...a, is_read: true })));
      setUnreadNotifications(0);
      setUnreadAnnouncements(0);
    } catch (error) {
      console.error("Failed to mark as read:", error);
    } finally {
      setLoading(false);
    }
  };

  // Mark single notification as read
  const handleMarkNotificationRead = async (notificationId: string) => {
    if (!user) return;
    try {
      await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationIds: [notificationId] }),
      });

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
      setUnreadNotifications((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  // Mark single announcement as read
  const handleMarkAnnouncementRead = async (announcementId: string) => {
    if (!user) return;
    try {
      await fetch("/api/announcements", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ announcementId }),
      });

      setAnnouncements((prev) =>
        prev.map((a) => (a.id === announcementId ? { ...a, is_read: true } : a))
      );
      setUnreadAnnouncements((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark announcement as read:", error);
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
        setReplyAnnouncement(null);
        setReplyContent("");
        // Mark as read
        handleMarkAnnouncementRead(replyAnnouncement.id);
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
  const { formatRelative } = useDateTime();

  // Format time ago wrapper for compatibility
  const timeAgo = (dateStr: string) => formatRelative(dateStr);

  // Total unread count (includes support chat messages)
  const totalUnread = unreadNotifications + unreadAnnouncements + supportUnread;

  // Get filtered items
  const getFilteredItems = () => {
    const announcementItems = announcements.map((a) => ({
      ...a,
      itemType: "announcement" as const,
    }));
    const notificationItems = notifications.map((n) => ({
      ...n,
      itemType: "notification" as const,
    }));

    switch (activeFilter) {
      case "announcements":
        // Sort pinned first, then by date
        return announcementItems.sort((a, b) => {
          if (a.is_pinned && !b.is_pinned) return -1;
          if (!a.is_pinned && b.is_pinned) return 1;
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        });
      case "messages":
        return notificationItems;
      default:
        // Combine and sort: pinned announcements first, then by date
        return [...announcementItems, ...notificationItems].sort((a, b) => {
          // Pinned announcements always come first
          const aIsPinned =
            a.itemType === "announcement" &&
            (a as (typeof announcementItems)[0]).is_pinned;
          const bIsPinned =
            b.itemType === "announcement" &&
            (b as (typeof announcementItems)[0]).is_pinned;
          if (aIsPinned && !bIsPinned) return -1;
          if (!aIsPinned && bIsPinned) return 1;
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        });
    }
  };

  const filteredItems = getFilteredItems();

  const getDropdownClasses = () => {
    switch (position) {
      case "top-left":
        return "absolute left-0 bottom-full mb-2 origin-bottom-left";
      case "top-right":
        return "absolute right-0 bottom-full mb-2 origin-bottom-right";
      case "bottom-right":
      default:
        return "absolute right-0 top-full mt-2 origin-top-right";
    }
  };

  return (
    <>
      <div className="relative" ref={dropdownRef}>
        {/* Bell Button */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="relative p-2 rounded-full transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {totalUnread > 0 && (
            <span
              className={`absolute bg-zh-primary text-white font-semibold rounded-full flex items-center justify-center ${
                badgePosition === "sidebar"
                  ? "-top-2 -right-2 h-5 w-5 text-[11px]"
                  : "top-0 right-0 h-4 w-4 text-[10px]"
              }`}
            >
              {totalUnread > 9 ? "9+" : totalUnread}
            </span>
          )}
        </button>

        {/* Dropdown */}
        {isOpen && (
          <div
            className={`${getDropdownClasses()} w-[420px] bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden`}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
              <h3 className="font-semibold text-zh-headline">Notifications</h3>
              {totalUnread > 0 && user && (
                <button
                  onClick={handleMarkAllRead}
                  disabled={loading}
                  className="text-xs text-zh-primary hover:text-purple-600 font-medium flex items-center gap-1"
                >
                  {loading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Check className="w-3 h-3" />
                  )}
                  Mark all as read
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="flex border-b">
              {(["announcements", "messages"] as FilterType[]).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  className={`flex-1 px-3 py-2 text-xs font-medium capitalize transition-colors ${
                    activeFilter === filter
                      ? "text-zh-primary border-b-2 border-zh-primary"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {filter === "announcements" ? "Announcements" : "Messages"}
                  {filter === "announcements" && unreadAnnouncements > 0 && (
                    <span className="ml-1 text-[10px] bg-zh-primary text-white px-1.5 py-0.5 rounded-full">
                      {unreadAnnouncements}
                    </span>
                  )}
                  {filter === "messages" && unreadNotifications > 0 && (
                    <span className="ml-1 text-[10px] bg-zh-primary text-white px-1.5 py-0.5 rounded-full">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Items List */}
            <div className="max-h-96 min-h-[200px] overflow-y-auto">
              {/* For "messages" tab, show support conversations list */}
              {activeFilter === "messages" && user ? (
                supportConversations.length === 0 ? (
                  <div className="p-8 text-center">
                    <MessageCircle className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">No messages yet!</p>
                    <p className="text-gray-400 text-xs mt-1">
                      When our team messages you, they'll appear here
                    </p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {supportConversations.slice(0, 5).map((conv) => (
                      <Link
                        key={conv.id}
                        href="/notifications?tab=support"
                        onClick={() => setIsOpen(false)}
                        className={`block py-3 px-4 hover:bg-gray-50 transition-colors ${
                          conv.unreadCount > 0 ? "bg-purple-600/5" : ""
                        }`}
                      >
                        <div className="flex gap-3">
                          <div className="shrink-0 w-8 h-8 rounded-full bg-linear-to-br from-zh-primary to-purple-600 flex items-center justify-center">
                            <MessageCircle className="w-4 h-4 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium text-sm text-zh-headline truncate">
                                {conv.subject || "Support Conversation"}
                              </p>
                              {conv.unreadCount > 0 && (
                                <span className="shrink-0 w-5 h-5 bg-zh-primary rounded-full text-white text-xs font-bold flex items-center justify-center">
                                  {conv.unreadCount}
                                </span>
                              )}
                            </div>
                            {conv.lastMessage && (
                              <p className="text-xs text-gray-500 truncate mt-0.5">
                                {conv.lastMessage.sender_type === "customer"
                                  ? "You: "
                                  : "Support: "}
                                {conv.lastMessage.content}
                              </p>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                    {supportConversations.length > 5 && (
                      <Link
                        href="/notifications?tab=support"
                        onClick={() => setIsOpen(false)}
                        className="block py-3 px-4 text-center text-sm text-zh-primary hover:underline"
                      >
                        View all {supportConversations.length} conversations →
                      </Link>
                    )}
                  </div>
                )
              ) : filteredItems.length === 0 ? (
                <div className="p-8 text-center">
                  <Bell className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">
                    {activeFilter === "announcements"
                      ? "No announcements yet!"
                      : "No notifications yet!"}
                  </p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredItems.map((item) => (
                    <div
                      key={`${item.itemType}-${item.id}`}
                      className={`py-3 px-4 hover:bg-gray-50 transition-colors ${
                        !item.is_read ? "bg-purple-600/5" : ""
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="shrink-0 w-8 h-8 rounded-full border border-gray-300 bg-gray-100 flex items-center justify-center">
                          {item.itemType === "announcement" ? (
                            <AnnouncementIcon
                              category={(item as Announcement).category}
                            />
                          ) : (
                            <NotificationIcon
                              type={(item as Notification).type}
                            />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1 flex-wrap">
                              {item.itemType === "announcement" &&
                                (item as Announcement).is_pinned && (
                                  <Pin className="w-3 h-3 text-zh-primary" />
                                )}
                              <p className="font-medium text-sm text-zh-headline truncate">
                                {item.title}
                              </p>
                              {item.itemType === "announcement" && (
                                <>
                                  <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded border border-gray-300 bg-gray-100 text-gray-600 capitalize">
                                    {(item as Announcement).category.replace(
                                      "_",
                                      " "
                                    )}
                                  </span>
                                  <span
                                    className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded capitalize ${
                                      (item as Announcement).priority ===
                                      "urgent"
                                        ? "bg-red-100 text-red-700 border border-red-200"
                                        : (item as Announcement).priority ===
                                            "high"
                                          ? "bg-amber-100 text-amber-700 border border-amber-200"
                                          : (item as Announcement).priority ===
                                              "low"
                                            ? "bg-gray-100 text-gray-600 border border-gray-200"
                                            : "bg-blue-100 text-blue-700 border border-blue-200"
                                    }`}
                                  >
                                    {(item as Announcement).priority}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 line-clamp-2 mt-0.5">
                            {item.itemType === "announcement"
                              ? (item as Announcement).content
                              : (item as Notification).message}
                          </p>
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-xs text-gray-500">
                              {timeAgo(item.created_at)}
                            </span>
                            <div className="flex items-center gap-2">
                              {item.itemType === "announcement" && user && (
                                <button
                                  onClick={() =>
                                    handleOpenReply(item as Announcement)
                                  }
                                  className="text-xs text-zh-primary hover:text-purple-600 font-medium flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  Reply
                                </button>
                              )}
                              {item.link && (
                                <Link
                                  href={item.link}
                                  onClick={() => {
                                    if (item.itemType === "announcement") {
                                      handleMarkAnnouncementRead(item.id);
                                    } else {
                                      handleMarkNotificationRead(item.id);
                                    }
                                    setIsOpen(false);
                                  }}
                                  className="text-xs text-zh-primary hover:text-purple-600 font-medium"
                                >
                                  View →
                                </Link>
                              )}
                              {!item.is_read && user && (
                                <button
                                  onClick={() =>
                                    item.itemType === "announcement"
                                      ? handleMarkAnnouncementRead(item.id)
                                      : handleMarkNotificationRead(item.id)
                                  }
                                  className="shrink-0 text-gray-500 hover:text-gray-700 flex items-center gap-1"
                                >
                                  <CheckCircle className="w-3 h-3" />{" "}
                                  <span className="text-xs">Mark as read</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {filteredItems.length > 0 && (
              <div className="p-3 border-t bg-gray-50">
                <Link
                  href="/notifications"
                  onClick={() => setIsOpen(false)}
                  className="block text-center text-sm text-gray-600 hover:text-zh-primary font-medium"
                >
                  View all notifications
                </Link>
              </div>
            )}
          </div>
        )}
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
                <p className="font-medium text-sm">{replyAnnouncement.title}</p>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                  {replyAnnouncement.content}
                </p>
              </div>
              <Textarea
                value={replyContent}
                onChange={(e) => setReplyContent(e.target.value)}
                placeholder="Write your reply..."
                className="min-h-[100px]"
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
    </>
  );
}
