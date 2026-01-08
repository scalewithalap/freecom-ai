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
  ArrowLeft,
  CheckCircle,
  ChevronRight,
  Clock,
  MessageCircle,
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

type FilterType = "announcements" | "order_updates" | "system" | "support";
type CombinedItem =
  | (Notification & { itemType: "notification" })
  | (Announcement & { itemType: "announcement" });

// Support conversation types
interface SupportMessage {
  id: string;
  conversation_id: string;
  sender_type: "admin" | "customer";
  sender_id: string;
  sender_name: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface SupportConversation {
  id: string;
  customer_id: string;
  subject: string;
  status: string;
  unreadCount: number;
  lastMessage?: SupportMessage;
  last_message_at: string;
  created_at: string;
}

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
  const [activeFilter, setActiveFilter] = useState<FilterType>("announcements");

  // Reply state
  const [showReplyModal, setShowReplyModal] = useState(false);
  const [replyAnnouncement, setReplyAnnouncement] =
    useState<Announcement | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [replyLoading, setReplyLoading] = useState(false);

  // Support chat state
  const [supportConversations, setSupportConversations] = useState<
    SupportConversation[]
  >([]);
  const [activeConversation, setActiveConversation] =
    useState<SupportConversation | null>(null);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>([]);
  const [supportReplyContent, setSupportReplyContent] = useState("");
  const [supportReplyLoading, setSupportReplyLoading] = useState(false);
  const [supportLoading, setSupportLoading] = useState(false);

  // Fetch all data
  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [notifRes, announceRes, supportRes] = await Promise.all([
        user ? fetch("/api/notifications?limit=50") : Promise.resolve(null),
        fetch("/api/announcements?limit=50"),
        user ? fetch("/api/customer/chat") : Promise.resolve(null),
      ]);

      if (notifRes?.ok) {
        const data = await notifRes.json();
        setNotifications(data.notifications || []);
      }

      if (announceRes.ok) {
        const data = await announceRes.json();
        setAnnouncements(data.announcements || []);
      }

      if (supportRes?.ok) {
        const data = await supportRes.json();
        setSupportConversations(data.conversations || []);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
      toast.error("Failed to load notifications");
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Handle URL tab parameter
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get("tab");
      if (tab === "support" && user) {
        setActiveFilter("support");
      }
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

  // Open a support conversation and fetch its messages
  const openSupportConversation = async (conversation: SupportConversation) => {
    setActiveConversation(conversation);
    setSupportLoading(true);
    try {
      const res = await fetch(
        `/api/customer/chat?conversationId=${conversation.id}`
      );
      if (res.ok) {
        const data = await res.json();
        setSupportMessages(data.messages || []);
        // Mark as read
        await fetch("/api/customer/chat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId: conversation.id }),
        });
        // Update local unread count
        setSupportConversations((prev) =>
          prev.map((c) =>
            c.id === conversation.id ? { ...c, unreadCount: 0 } : c
          )
        );
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error);
      toast.error("Failed to load messages");
    } finally {
      setSupportLoading(false);
    }
  };

  // Send a reply in support conversation
  const handleSendSupportReply = async () => {
    if (!activeConversation || !supportReplyContent.trim()) return;
    setSupportReplyLoading(true);
    try {
      const res = await fetch("/api/customer/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversation.id,
          content: supportReplyContent.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSupportMessages((prev) => [...prev, data.message]);
        setSupportReplyContent("");
        // Update conversation list
        setSupportConversations((prev) =>
          prev.map((c) =>
            c.id === activeConversation.id
              ? {
                  ...c,
                  lastMessage: data.message,
                  last_message_at: new Date().toISOString(),
                }
              : c
          )
        );
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(errorData.error || "Failed to send message!");
      }
    } catch (error) {
      console.error("Failed to send reply:", error);
      toast.error("Failed to send message!");
    } finally {
      setSupportReplyLoading(false);
    }
  };

  // Go back from conversation view to list
  const closeSupportConversation = () => {
    setActiveConversation(null);
    setSupportMessages([]);
    setSupportReplyContent("");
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
      <main className="min-h-screen pb-20 glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Header */}
          <PageHeader
            icon={Bell}
            title=""
            gradientTitle="Notifications"
            subtitle={
              unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount > 1 ? "s" : ""}`
                : "All caught up!"
            }
          />

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2 justify-between mb-6 items-center">
            <div className="flex flex-wrap gap-2 justify-center items-center">
              {(
                [
                  { value: "announcements", label: "Announcements" },
                  ...(user
                    ? [{ value: "support", label: "Support Messages" }]
                    : []),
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
            <div className="flex items-center gap-3 mt-4 md:mt-0 md:justify-end">
              <Link href="/shop" className="flex items-center">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Store
              </Link>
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
          </div>

          {/* Content Area */}
          {activeFilter === "support" ? (
            /* Support Messages View */
            <div className="space-y-4">
              {!user ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                  <MessageCircle className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Sign in to view support messages.
                  </h3>
                  <p className="text-gray-500">
                    You need to be signed in to view and reply to support
                    messages.
                  </p>
                </div>
              ) : activeConversation ? (
                /* Message View */
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  {/* Conversation Header */}
                  <div className="px-6 py-4 border-b bg-linear-to-r from-zh-primary/5 to-purple-500/5 flex items-center gap-4">
                    <button
                      onClick={closeSupportConversation}
                      className="p-2 hover:bg-white/70 rounded-lg transition-colors"
                    >
                      <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900">
                        {activeConversation.subject || "Support Conversation"}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {formatDateDisplay(activeConversation.created_at)}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`capitalize ${
                        activeConversation.status === "open"
                          ? "border-green-500 text-green-600"
                          : "border-gray-400 text-gray-500"
                      }`}
                    >
                      {activeConversation.status}
                    </Badge>
                  </div>

                  {/* Messages */}
                  <div className="p-6 max-h-[500px] overflow-y-auto space-y-4">
                    {supportLoading ? (
                      <div className="flex justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-zh-primary" />
                      </div>
                    ) : supportMessages.length === 0 ? (
                      <p className="text-center text-gray-500 py-8">
                        No messages in this conversation yet.
                      </p>
                    ) : (
                      supportMessages.map((msg) => {
                        // Generate consistent random support name based on message id
                        const supportNames = [
                          "Emma",
                          "Sophia",
                          "Olivia",
                          "Ava",
                          "Isabella",
                        ];
                        const nameIndex =
                          msg.id.charCodeAt(0) % supportNames.length;
                        const supportAgentName = `${supportNames[nameIndex]} from Support`;

                        return (
                          <div
                            key={msg.id}
                            className={`flex ${
                              msg.sender_type === "customer"
                                ? "justify-end"
                                : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[80%] rounded-xl px-4 py-3 ${
                                msg.sender_type === "customer"
                                  ? "bg-purple-600/10 text-zh-headline"
                                  : "bg-gray-100 text-zh-headline"
                              }`}
                            >
                              <p className="text-xs font-medium text-zh-primary mb-1">
                                {msg.sender_type === "customer"
                                  ? "You"
                                  : supportAgentName}
                              </p>
                              <p className="text-sm whitespace-pre-wrap">
                                {msg.content}
                              </p>
                              <p className="text-xs mt-1 text-gray-400">
                                {formatDateDisplay(msg.created_at)}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Reply Input - Only show if conversation is not closed */}
                  {activeConversation.status === "closed" ? (
                    <div className="px-6 py-4 border-t bg-gray-100 text-center">
                      <p className="text-sm text-gray-600">
                        This conversation has been closed by the support agent.
                      </p>
                    </div>
                  ) : (
                    <div className="px-6 py-4 border-t bg-gray-50">
                      <div className="flex gap-3">
                        <Textarea
                          value={supportReplyContent}
                          onChange={(e) =>
                            setSupportReplyContent(e.target.value)
                          }
                          placeholder="Type your message..."
                          className="flex-1 min-h-[44px] max-h-32 resize-none items-center"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSendSupportReply();
                            }
                          }}
                        />
                        <Button
                          onClick={handleSendSupportReply}
                          disabled={
                            !supportReplyContent.trim() || supportReplyLoading
                          }
                          className="bg-zh-primary hover:bg-[#a00000] h-auto"
                        >
                          {supportReplyLoading ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <Send className="w-5 h-5" />
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : supportConversations.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                  <MessageCircle className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No messages from the support team!
                  </h3>
                  <p className="text-gray-500">
                    When our support team messages you, they'll appear here.
                  </p>
                </div>
              ) : (
                /* Conversation List */
                supportConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => openSupportConversation(conv)}
                    className={`w-full bg-white rounded-2xl border p-6 text-left transition-all hover:shadow-md shadow-sm ${
                      conv.unreadCount > 0
                        ? "border-zh-primary/20 shadow-sm"
                        : "border-gray-200"
                    }`}
                  >
                    <div className="flex gap-4">
                      <div
                        className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${
                          conv.unreadCount > 0
                            ? "bg-zh-primary/10"
                            : "bg-gray-100"
                        }`}
                      >
                        <MessageCircle className="w-5 h-5 text-zh-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3 mb-1">
                          <div className="flex items-center gap-2">
                            <h3
                              className={`font-semibold ${
                                conv.unreadCount > 0
                                  ? "text-gray-900"
                                  : "text-gray-700"
                              }`}
                            >
                              {conv.subject || "Support Conversation"}
                            </h3>
                            {conv.unreadCount > 0 && (
                              <Badge className="bg-zh-primary text-white text-xs">
                                {conv.unreadCount} new
                              </Badge>
                            )}
                          </div>
                          <span className="text-xs text-gray-400 whitespace-nowrap flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDateDisplay(conv.last_message_at)}
                          </span>
                        </div>
                        {conv.lastMessage && (
                          <p className="text-gray-600 truncate mb-2">
                            {conv.lastMessage.sender_type === "customer"
                              ? "You: "
                              : "Support: "}
                            {conv.lastMessage.content}
                          </p>
                        )}
                        <div className="flex items-center justify-between">
                          <Badge
                            variant="outline"
                            className={`capitalize text-xs ${
                              conv.status === "open"
                                ? "border-green-500 text-green-600"
                                : conv.status === "resolved"
                                  ? "border-blue-500 text-blue-600"
                                  : "border-gray-400 text-gray-500"
                            }`}
                          >
                            {conv.status}
                          </Badge>
                          <ChevronRight className="w-5 h-5 text-gray-400" />
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          ) : (
            /* Notifications List */
            <div className="space-y-4">
              {filteredItems.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                  <Bell className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    No notifications!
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
                    className={`bg-white rounded-2xl border border-gray-200 shadow-sm p-6 transition-all hover:shadow-md ${
                      !item.is_read ? "border-zh-primary/20" : "border-gray-100"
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
                          <NotificationIcon
                            type={(item as Notification).type}
                          />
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
                                !item.is_read
                                  ? "text-gray-900"
                                  : "text-gray-700"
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
                          {item.itemType === "announcement" && user && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() =>
                                handleOpenReply(item as Announcement)
                              }
                              className="h-8 hover:bg-purple-600"
                            >
                              <MessageSquare className="w-4 h-4 mr-1" />
                              Reply
                            </Button>
                          )}
                          {item.link && (
                            <Link href={item.link}>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => handleMarkRead(item)}
                                className="bg-purple-600 hover:bg-zh-primary h-8"
                              >
                                View Details →
                              </Button>
                            </Link>
                          )}
                          {!item.is_read && user && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleMarkRead(item)}
                              className="text-gray-700 hover:bg-transparent hover:text-gray-900 h-8"
                            >
                              <CheckCircle className="w-4 h-4 mr-0.5" />
                              Mark as read
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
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
