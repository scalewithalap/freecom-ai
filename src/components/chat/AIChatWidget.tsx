"use client";

import { useState, useRef, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import {
  X,
  Send,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Bot,
  Sparkles,
  MessageCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/lib/site-config";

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
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-14 h-14 bg-linear-to-r from-us-primary to-purple-600 rounded-full shadow-xl shadow-us-primary/30 flex items-center justify-center text-white hover:scale-105 hover:shadow-2xl transition-all duration-300 group"
            aria-label="Open AI support chat"
          >
            <Sparkles className="w-6 h-6 group-hover:rotate-12 transition-transform" />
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
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50 w-[360px] md:w-[400px] h-[600px] max-h-[80vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col font-sans ring-1 ring-black/5"
          >
            {/* Header */}
            <div className="bg-linear-to-r from-us-primary to-purple-600 text-white p-5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <Image
                  src="/images/zaya_avatar.png"
                  alt="AI Avatar"
                  width={100}
                  height={100}
                  className="w-10 h-10 backdrop-blur-sm rounded-full justify-center border-2 border-white/30"
                />

                <div>
                  <h3 className="font-bold text-white text-base leading-tight">
                    Zaya - AI Support
                  </h3>
                  <p className="text-xs text-white/80 font-medium">
                    {siteConfig.branding.aiChatTagline}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 flex items-center justify-center hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#fafafa]">
              {/* Welcome Content */}
              {showWelcome && messages.length === 0 && (
                <div className="text-center pt-2 pb-6 animate-fade-in">
                  <div className="w-20 h-20 bg-white rounded-3xl shadow-sm border border-gray-100 flex items-center justify-center mx-auto mb-3 rotate-3 hover:rotate-0 transition-transform duration-300">
                    <span className="text-4xl">👋</span>
                  </div>
                  <h4 className="font-heading font-extrabold text-xl text-us-headline mb-2">
                    Hey, {user?.firstName || "Visionary"}.
                  </h4>
                  <p className="text-sm text-gray-500 mb-6 mx-auto leading-relaxed">
                    I'm Zaya, a helpful AI assistant. I can help with our
                    products, bundles, AI tools, orders, pricing, or technical
                    questions.
                  </p>

                  <div className="flex flex-col gap-2.5">
                    {[
                      "How do credits work?",
                      "Where is my order?",
                      "Upgrade my plan",
                    ].map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          setInput(q);
                          inputRef.current?.focus();
                        }}
                        className="px-4 py-3 bg-white border border-gray-200 text-us-headline text-sm font-medium rounded-xl hover:border-us-primary hover:text-us-primary hover:shadow-md transition-all duration-200 text-left flex items-center justify-between group"
                      >
                        {q}
                        <Send className="w-3 h-3 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all text-us-primary" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Message List */}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  } animate-scale-in`}
                >
                  <div
                    className={`max-w-[85%] px-5 py-3.5 shadow-sm ${
                      message.role === "user"
                        ? "bg-linear-to-r from-us-primary to-purple-600 text-white rounded-2xl rounded-tr-sm"
                        : "bg-white border border-gray-100 text-gray-800 rounded-2xl rounded-tl-sm"
                    }`}
                  >
                    {/* Sender Label for Assistant */}
                    {message.role === "assistant" && (
                      <div className="flex items-center gap-2 mb-1">
                        <Bot className="w-3 h-3 text-us-primary" />
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                          Zaya AI
                        </span>
                      </div>
                    )}

                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </div>

                    {/* Human Handoff */}
                    {message.needsHumanHandoff && (
                      <div className="mt-4 pt-3 border-t border-gray-100/50">
                        <Link href="/contact" className="block">
                          <Button
                            size="sm"
                            className="w-full bg-white text-us-headline border border-gray-200 hover:bg-gray-50 hover:text-us-primary h-9 text-xs font-bold shadow-sm"
                          >
                            <MessageCircle className="w-3 h-3 mr-2" />
                            Talk to Human
                          </Button>
                        </Link>
                      </div>
                    )}

                    {/* Feedback */}
                    {message.role === "assistant" &&
                      !message.needsHumanHandoff &&
                      !message.feedbackGiven && (
                        <div className="mt-3 flex items-center gap-3 pt-2 border-t border-gray-50">
                          <span className="text-[10px] text-gray-400 font-medium">
                            Helpful?
                          </span>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleFeedback(message.id, true)}
                              className="p-1 text-gray-300 hover:text-green-500 hover:bg-green-50 rounded transition-all"
                            >
                              <ThumbsUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleFeedback(message.id, false)}
                              className="p-1 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                            >
                              <ThumbsDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}
                  </div>
                </div>
              ))}

              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
                    <div className="flex gap-1.5">
                      <span
                        className="w-2 h-2 bg-us-primary/40 rounded-full animate-bounce"
                        style={{ animationDelay: "0ms" }}
                      />
                      <span
                        className="w-2 h-2 bg-us-primary/40 rounded-full animate-bounce"
                        style={{ animationDelay: "150ms" }}
                      />
                      <span
                        className="w-2 h-2 bg-us-primary/40 rounded-full animate-bounce"
                        style={{ animationDelay: "300ms" }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 bg-white border-t border-gray-100">
              <div className="relative flex items-center shadow-sm rounded-full bg-gray-50 focus-within:ring-2 focus-within:ring-us-primary/20 focus-within:bg-white transition-all duration-300">
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask Zaya..."
                  disabled={isLoading}
                  className="flex-1 px-5 py-3.5 bg-transparent text-sm focus:outline-none placeholder:text-gray-400 text-gray-800"
                />

                <div className="pr-2">
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || isLoading}
                    className="w-10 h-10 bg-linear-to-br from-us-primary to-purple-600 text-white rounded-full flex items-center justify-center hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:scale-100 disabled:shadow-none transition-all duration-200"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                  </button>{" "}
                </div>
              </div>
              <p className="text-[11px] text-gray-400 mt-2.5 text-center font-medium">
                {siteConfig.branding.aiChatDisclaimer}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
