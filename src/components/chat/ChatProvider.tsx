"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useUser } from "@clerk/nextjs";
import { createClient } from "@supabase/supabase-js";

// Types
interface Message {
  id: string;
  conversation_id: string;
  sender_type: "admin" | "customer";
  sender_id: string;
  sender_name: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface Conversation {
  id: string;
  customer_id: string;
  subject: string;
  status: string;
  priority: string;
  unreadCount: number;
  lastMessage?: Message;
  last_message_at: string;
  created_at: string;
}

interface ChatContextType {
  // State
  isOpen: boolean;
  isMinimized: boolean;
  activeConversationId: string | null;
  conversations: Conversation[];
  messages: Message[];
  unreadCount: number;
  loading: boolean;

  // Actions
  openChat: (conversationId?: string) => void;
  closeChat: () => void;
  minimizeChat: () => void;
  sendMessage: (content: string) => Promise<void>;
  markAsRead: (conversationId: string) => Promise<void>;
  refreshConversations: () => Promise<void>;
}

const ChatContext = createContext<ChatContextType | null>(null);

export function useChatContext() {
  const context = useContext(ChatContext);
  if (!context) {
    throw new Error("useChatContext must be used within a ChatProvider");
  }
  return context;
}

// Supabase client for realtime
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface ChatProviderProps {
  children: ReactNode;
}

export function ChatProvider({ children }: ChatProviderProps) {
  const { isSignedIn } = useUser();

  // UI State
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);

  // Data State
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [customerId, setCustomerId] = useState<string | null>(null);

  // Fetch conversations
  const refreshConversations = useCallback(async () => {
    if (!isSignedIn) return;

    try {
      const res = await fetch("/api/customer/chat");
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
        setUnreadCount(data.unreadCount || 0);

        // Store customer ID for realtime subscription
        if (data.conversations.length > 0) {
          setCustomerId(data.conversations[0].customer_id);
        }
      }
    } catch (error) {
      console.error("Error fetching conversations:", error);
    }
  }, [isSignedIn]);

  // Fetch messages for active conversation
  const fetchMessages = useCallback(async (conversationId: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/customer/chat?conversationId=${conversationId}`
      );
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Open chat
  const openChat = useCallback(
    (conversationId?: string) => {
      setIsOpen(true);
      setIsMinimized(false);
      if (conversationId) {
        setActiveConversationId(conversationId);
        fetchMessages(conversationId);
      } else {
        // Going back to list - reset state
        setActiveConversationId(null);
        setMessages([]);
      }
    },
    [fetchMessages]
  );

  // Close chat
  const closeChat = useCallback(() => {
    setIsOpen(false);
    setIsMinimized(false);
    setActiveConversationId(null);
    setMessages([]);
  }, []);

  // Minimize chat
  const minimizeChat = useCallback(() => {
    setIsMinimized(true);
    setIsOpen(false);
  }, []);

  // Send message
  const sendMessage = useCallback(
    async (content: string) => {
      if (!activeConversationId || !content.trim()) return;

      const res = await fetch("/api/customer/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeConversationId,
          content,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to send message");
      }

      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);

      // Refresh conversations to update lastMessage
      refreshConversations();
    },
    [activeConversationId, refreshConversations]
  );

  // Mark as read
  const markAsRead = useCallback(
    async (conversationId: string) => {
      try {
        await fetch("/api/customer/chat", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId }),
        });

        // Update local state
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0 } : c
          )
        );

        // Recalculate total unread
        setUnreadCount((prev) => {
          const conv = conversations.find((c) => c.id === conversationId);
          return Math.max(0, prev - (conv?.unreadCount || 0));
        });
      } catch (error) {
        console.error("Error marking as read:", error);
      }
    },
    [conversations]
  );

  // Initial fetch and periodic refresh
  useEffect(() => {
    if (isSignedIn) {
      refreshConversations();

      // Periodic refresh every 30s to catch new conversations
      const interval = setInterval(() => {
        refreshConversations();
      }, 30000);

      return () => clearInterval(interval);
    }
  }, [isSignedIn, refreshConversations]);

  // When active conversation changes, mark as read
  useEffect(() => {
    if (activeConversationId && isOpen) {
      markAsRead(activeConversationId);
    }
  }, [activeConversationId, isOpen, markAsRead]);

  // Listen for openSupportChat event from NotificationBell
  useEffect(() => {
    const handleOpenSupportChat = () => {
      openChat();
    };

    window.addEventListener("openSupportChat", handleOpenSupportChat);
    return () => {
      window.removeEventListener("openSupportChat", handleOpenSupportChat);
    };
  }, [openChat]);

  // Supabase Realtime subscription
  useEffect(() => {
    if (!isSignedIn || !supabaseUrl || !supabaseAnonKey) return;

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Subscribe to new messages
    const channel = supabase
      .channel("customer-messages")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "support_messages",
        },
        (payload) => {
          const newMessage = payload.new as Message;

          // If it's an admin message for one of our conversations
          if (newMessage.sender_type === "admin") {
            // Check if this message belongs to one of our conversations
            const isOurConversation = conversations.some(
              (c) => c.id === newMessage.conversation_id
            );

            if (isOurConversation) {
              // If chat is open and viewing this conversation, add the message
              if (
                isOpen &&
                activeConversationId === newMessage.conversation_id
              ) {
                setMessages((prev) => [...prev, newMessage]);
                // Mark as read immediately since we're viewing it
                markAsRead(newMessage.conversation_id);
              } else {
                // Update unread count
                setUnreadCount((prev) => prev + 1);
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === newMessage.conversation_id
                      ? { ...c, unreadCount: (c.unreadCount || 0) + 1 }
                      : c
                  )
                );
              }

              // Refresh conversations to get updated last_message
              refreshConversations();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    isSignedIn,
    conversations,
    isOpen,
    activeConversationId,
    markAsRead,
    refreshConversations,
  ]);

  const value: ChatContextType = {
    isOpen,
    isMinimized,
    activeConversationId,
    conversations,
    messages,
    unreadCount,
    loading,
    openChat,
    closeChat,
    minimizeChat,
    sendMessage,
    markAsRead,
    refreshConversations,
  };

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
