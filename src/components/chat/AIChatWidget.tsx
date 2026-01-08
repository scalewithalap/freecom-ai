"use client";

import { useState, useRef, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  User,
  Bot,
  Sparkles,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  confidence?: number;
  needsHumanHandoff?: boolean;
  feedbackGiven?: "helpful" | "not_helpful";
}

export function AIChatWidget() {
  const { user, isLoaded } = useUser();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [isFeatureEnabled, setIsFeatureEnabled] = useState<boolean | null>(
    null
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Hide on admin pages
  const isAdminPage = pathname?.startsWith("/admin");

  // Check if support_chat feature is enabled
  useEffect(() => {
    const checkFeatureEnabled = async () => {
      try {
        const res = await fetch("/api/ai/features");
        if (res.ok) {
          const data = await res.json();
          const supportChatFeature = data.features?.find(
            (f: any) => f.feature_key === "support_chat"
          );
          setIsFeatureEnabled(supportChatFeature?.is_active ?? false);
        } else {
          // If API fails, default to hidden
          setIsFeatureEnabled(false);
        }
      } catch (error) {
        console.error("Error checking chat feature status:", error);
        setIsFeatureEnabled(false);
      }
    };

    checkFeatureEnabled();
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setShowWelcome(false);

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          history: messages.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await response.json();

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.response || "I'm sorry, I couldn't process that request.",
        timestamp: new Date(),
        confidence: data.confidence,
        needsHumanHandoff: data.needsHumanHandoff,
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "I'm having trouble connecting right now. Please try again in a moment.",
          timestamp: new Date(),
          needsHumanHandoff: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFeedback = async (messageId: string, helpful: boolean) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? { ...m, feedbackGiven: helpful ? "helpful" : "not_helpful" }
          : m
      )
    );

    // Could send feedback to API here for analytics
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Don't render if: not loaded, on admin page, or feature is disabled
  if (!isLoaded || isAdminPage || isFeatureEnabled === false) return null;

  // Still loading feature status - don't show yet
  if (isFeatureEnabled === null) return null;

  return (
    <>
      {/* Chat Toggle Button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-14 h-14 bg-linear-to-r from-purple-600 to-indigo-600 rounded-full shadow-lg flex items-center justify-center text-white hover:scale-110 transition-transform"
            aria-label="Open AI support chat"
          >
            <Sparkles className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-[350px] md:w-[400px] h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-linear-to-r from-purple-600 to-indigo-600 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm">AI Support</h3>
                  <p className="text-xs text-white/80">Always here to help</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Welcome Message */}
              {showWelcome && messages.length === 0 && (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Bot className="w-8 h-8 text-purple-600" />
                  </div>
                  <h4 className="font-bold text-gray-900 mb-2">
                    Hey{user?.firstName ? `, ${user.firstName}` : ""}! 👋
                  </h4>
                  <p className="text-sm text-gray-600 mb-4">
                    I'm Zaya, your AI Support assistant. Ask me anything about
                    our products, bundles, pricing, your account, or how to use
                    our AI tools.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {[
                      "How do AI credits work?",
                      "Help with my order",
                      "Subscription questions",
                    ].map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          setInput(q);
                          inputRef.current?.focus();
                        }}
                        className="px-3 py-1.5 bg-gray-100 text-gray-700 text-xs rounded-full hover:bg-gray-200 transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Message List */}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] ${
                      message.role === "user"
                        ? "bg-purple-600 text-white rounded-2xl rounded-br-md"
                        : "bg-gray-100 text-gray-900 rounded-2xl rounded-bl-md"
                    } px-4 py-3`}
                  >
                    <div className="flex items-start gap-2">
                      {message.role === "assistant" && (
                        <Bot className="w-4 h-4 mt-0.5 text-purple-600 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm whitespace-pre-wrap wrap-break-word">
                          {message.content}
                        </p>

                        {/* Human handoff suggestion */}
                        {message.needsHumanHandoff && (
                          <div className="mt-3 pt-3 border-t border-gray-200">
                            <p className="text-xs text-gray-500 mb-2">
                              Would you like to chat with a human?
                            </p>
                            <Link href="/contact">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs h-7"
                              >
                                <MessageCircle className="w-3 h-3 mr-1" />
                                Contact Support
                              </Button>
                            </Link>
                          </div>
                        )}

                        {/* Feedback buttons */}
                        {message.role === "assistant" &&
                          !message.needsHumanHandoff &&
                          !message.feedbackGiven && (
                            <div className="mt-2 flex items-center gap-2">
                              <span className="text-xs text-gray-400">
                                Was this helpful? Your feedback helps us
                                improve.
                              </span>
                              <button
                                onClick={() => handleFeedback(message.id, true)}
                                className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                              >
                                <ThumbsUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() =>
                                  handleFeedback(message.id, false)
                                }
                                className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                              >
                                <ThumbsDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                        {message.feedbackGiven && (
                          <p className="text-xs text-gray-400 mt-2">
                            Thanks for your feedback!
                          </p>
                        )}
                      </div>
                      {message.role === "user" && (
                        <User className="w-4 h-4 mt-0.5 text-white/70 shrink-0" />
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {/* Typing indicator */}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-2xl rounded-bl-md px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Bot className="w-4 h-4 text-purple-600" />
                      <div className="flex gap-1">
                        <span
                          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: "0ms" }}
                        />
                        <span
                          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: "150ms" }}
                        />
                        <span
                          className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                          style={{ animationDelay: "300ms" }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-gray-100 bg-gray-50">
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Type your message..."
                  disabled={isLoading}
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 disabled:opacity-50"
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim() || isLoading}
                  className="p-2.5 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-2 text-center">
                AI-powered support • Human help available
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
