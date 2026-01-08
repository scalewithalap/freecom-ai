"use client";

import { useState, useEffect, useRef } from "react";
import { useUser } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { MessageCircle, X, Loader2, ChevronLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";

interface Message {
  id: string;
  conversation_id: string;
  sender_type: "customer" | "admin";
  sender_id: string;
  sender_name: string;
  content: string;
  is_read: boolean;
  created_at: string;
  support_attachments?: {
    id: string;
    file_name: string;
    file_type: string;
    file_size: number;
  }[];
}

interface Conversation {
  id: string;
  subject: string;
  status: string;
  last_message_at: string;
  unreadCount: number;
  lastMessage?: Message;
}

export function ChatWidget() {
  const { user, isLoaded } = useUser();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [loading, setLoading] = useState(true);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [newConversation, setNewConversation] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Hide on admin pages
  const isAdminPage = pathname?.startsWith("/admin");

  // Check subscription status
  useEffect(() => {
    if (!isLoaded || !user) return;

    const checkSubscription = async () => {
      try {
        const res = await fetch("/api/subscription");
        if (res.ok) {
          const data = await res.json();
          setIsPremium(data.isSubscriber === true);
        }
      } catch (error) {
        console.error("Error checking subscription:", error);
      } finally {
        setLoading(false);
      }
    };

    checkSubscription();
  }, [isLoaded, user]);

  // Fetch conversations
  useEffect(() => {
    if (!isPremium || !isOpen) return;

    const fetchConversations = async () => {
      try {
        const res = await fetch("/api/chat");
        if (res.ok) {
          const data = await res.json();
          setConversations(data.conversations || []);
        }
      } catch (error) {
        console.error("Error fetching conversations:", error);
      }
    };

    fetchConversations();
  }, [isPremium, isOpen]);

  // Fetch messages for active conversation
  useEffect(() => {
    if (!activeConversation) return;

    const fetchMessages = async () => {
      setMessagesLoading(true);
      try {
        const res = await fetch(`/api/chat/${activeConversation.id}`);
        if (res.ok) {
          const data = await res.json();
          setMessages(data.messages || []);
        }
      } catch (error) {
        console.error("Error fetching messages:", error);
      } finally {
        setMessagesLoading(false);
      }
    };

    fetchMessages();
  }, [activeConversation]);

  // Subscribe to realtime messages using shared Supabase client
  useEffect(() => {
    if (!activeConversation) return;

    // Import the shared client - avoid creating new instances
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) return;

    // Use dynamic import to get the shared client
    let isMounted = true;
    let cleanupFn: (() => void) | null = null;

    const setupSubscription = async () => {
      try {
        // Import the shared supabase instance
        const { supabase } = await import("@/lib/supabase/client");

        if (!isMounted) return;

        const channel = supabase
          .channel(`chat:${activeConversation.id}`)
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "support_messages",
              filter: `conversation_id=eq.${activeConversation.id}`,
            },
            (payload) => {
              if (!isMounted) return;
              const newMessage = payload.new as Message;
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMessage.id)) return prev;
                return [...prev, newMessage];
              });
            }
          )
          .subscribe();

        cleanupFn = () => {
          supabase.removeChannel(channel);
        };
      } catch (error) {
        console.error("Failed to setup realtime subscription:", error);
      }
    };

    setupSubscription();

    return () => {
      isMounted = false;
      if (cleanupFn) {
        cleanupFn();
      }
    };
  }, [activeConversation]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (
    content: string,
    attachmentIds?: string[]
  ) => {
    if (!content.trim()) return;

    if (newConversation) {
      // Create new conversation
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: content }),
        });
        if (res.ok) {
          const data = await res.json();
          setActiveConversation(data.conversation);
          setMessages([data.message]);
          setNewConversation(false);
          // Refresh conversations list
          const convRes = await fetch("/api/chat");
          if (convRes.ok) {
            const convData = await convRes.json();
            setConversations(convData.conversations || []);
          }
        }
      } catch (error) {
        console.error("Error creating conversation:", error);
      }
    } else if (activeConversation) {
      // Send message to existing conversation
      try {
        const res = await fetch(`/api/chat/${activeConversation.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content, attachmentIds }),
        });
        if (res.ok) {
          const data = await res.json();
          setMessages((prev) => [...prev, data.message]);
        }
      } catch (error) {
        console.error("Error sending message:", error);
      }
    }
  };

  const handleUpload = async (file: File): Promise<string | null> => {
    if (!activeConversation) return null;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`/api/chat/${activeConversation.id}/upload`, {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const data = await res.json();
        return data.attachment.id;
      }
    } catch (error) {
      console.error("Error uploading file:", error);
    }
    return null;
  };

  if (loading || !isLoaded) return null;
  if (!isPremium || isAdminPage) return null;

  return (
    <>
      {/* Chat Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-14 h-14 bg-linear-to-r from-zh-primary to-purple-600 rounded-full shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform"
          aria-label="Open support chat"
        >
          <MessageCircle className="w-6 h-6" />
          {conversations.some((c) => c.unreadCount > 0) && (
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full text-xs text-black font-bold flex items-center justify-center">
              !
            </span>
          )}
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-[350px] md:w-[400px] h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-linear-to-r from-zh-primary to-purple-600 text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {(activeConversation || newConversation) && (
                <button
                  onClick={() => {
                    setActiveConversation(null);
                    setNewConversation(false);
                    setMessages([]);
                  }}
                  className="p-1 hover:bg-white/20 rounded"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <MessageCircle className="w-5 h-5" />
              <span className="font-bold">
                {newConversation
                  ? "New Conversation"
                  : activeConversation
                    ? activeConversation.subject
                    : "Support Chat"}
              </span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-white/20 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col">
            {!activeConversation && !newConversation ? (
              // Conversations List
              <div className="flex-1 overflow-y-auto">
                <div className="p-4">
                  <Button
                    onClick={() => setNewConversation(true)}
                    className="w-full bg-zh-primary hover:bg-purple-600 text-white mb-4"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Conversation
                  </Button>

                  {conversations.length === 0 ? (
                    <p className="text-center text-gray-500 py-8">
                      No conversations yet. Start one!
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {conversations.map((conv) => (
                        <button
                          key={conv.id}
                          onClick={() => setActiveConversation(conv)}
                          className="w-full p-3 text-left bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-sm truncate">
                              {conv.subject}
                            </span>
                            {conv.unreadCount > 0 && (
                              <span className="bg-zh-primary text-white text-xs px-2 py-0.5 rounded-full">
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                          {conv.lastMessage && (
                            <p className="text-xs text-gray-500 truncate mt-1">
                              {conv.lastMessage.content}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              // Messages View
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messagesLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                  ) : newConversation ? (
                    <p className="text-center text-gray-500 text-sm py-4">
                      Type your message below to start a conversation with our
                      support team.
                    </p>
                  ) : (
                    messages.map((msg) => (
                      <ChatMessage
                        key={msg.id}
                        message={msg}
                        isOwn={msg.sender_type === "customer"}
                        conversationId={activeConversation?.id || ""}
                      />
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <ChatInput
                  onSend={handleSendMessage}
                  onUpload={activeConversation ? handleUpload : undefined}
                  disabled={messagesLoading}
                />
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
