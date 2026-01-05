"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Brain,
  Send,
  Loader2,
  Plus,
  MessageSquare,
  Trash2,
  User,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCreditBalance } from "../CreditContext";
import { UpgradePrompt } from "@/components/credits";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
}

export default function BusinessBrainPage() {
  const router = useRouter();
  const { balance, refreshBalance } = useCreditBalance();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<Conversation | null>(null);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeConversation?.messages]);

  const startNewConversation = () => {
    const newConvo: Conversation = {
      id: Date.now().toString(),
      title: "New Conversation",
      messages: [],
      createdAt: new Date(),
    };
    setConversations([newConvo, ...conversations]);
    setActiveConversation(newConvo);
  };

  const handleSend = async () => {
    if (!input.trim() || isThinking || !activeConversation) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    // Update conversation with user message
    const updatedConvo = {
      ...activeConversation,
      messages: [...activeConversation.messages, userMessage],
      title:
        activeConversation.messages.length === 0
          ? input.slice(0, 50) + (input.length > 50 ? "..." : "")
          : activeConversation.title,
    };

    setActiveConversation(updatedConvo);
    setConversations(
      conversations.map((c) => (c.id === updatedConvo.id ? updatedConvo : c))
    );
    setInput("");
    setIsThinking(true);

    try {
      const response = await fetch("/api/ai/brain/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          conversationId: activeConversation.id,
          history: activeConversation.messages.slice(-10),
        }),
      });

      const data = await response.json();

      // Handle access control errors with toast + upgrade prompt
      if (response.status === 403) {
        if (data.code === "INSUFFICIENT_CREDITS") {
          toast.error("Insufficient Credits", {
            description: "You don't have enough credits for this action.",
            action: {
              label: "Get Credits",
              onClick: () => router.push("/pricing"),
            },
          });
        } else if (data.needsUpgrade) {
          toast.error("Upgrade Required", {
            description: data.error || "This feature requires a higher tier.",
            action: {
              label: "Upgrade Plan",
              onClick: () => router.push("/pricing"),
            },
          });
        }
        // Remove the user message since request failed
        setActiveConversation(activeConversation);
        setConversations(
          conversations.map((c) =>
            c.id === activeConversation.id ? activeConversation : c
          )
        );
        return;
      }

      if (!response.ok) {
        toast.error("Generation Failed", {
          description: data.error || "Something went wrong. Please try again.",
        });
        // Remove the user message since request failed
        setActiveConversation(activeConversation);
        setConversations(
          conversations.map((c) =>
            c.id === activeConversation.id ? activeConversation : c
          )
        );
        return;
      }

      if (data.response) {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: data.response,
          timestamp: new Date(),
        };

        const finalConvo = {
          ...updatedConvo,
          messages: [...updatedConvo.messages, assistantMessage],
        };

        setActiveConversation(finalConvo);
        setConversations(
          conversations.map((c) => (c.id === finalConvo.id ? finalConvo : c))
        );
        await refreshBalance();
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast.error("Network Error", {
        description: "Please check your connection and try again.",
      });
      // Remove the user message since request failed
      setActiveConversation(activeConversation);
      setConversations(
        conversations.map((c) =>
          c.id === activeConversation.id ? activeConversation : c
        )
      );
    } finally {
      setIsThinking(false);
    }
  };

  const deleteConversation = (id: string) => {
    setConversations(conversations.filter((c) => c.id !== id));
    if (activeConversation?.id === id) {
      setActiveConversation(null);
    }
  };

  const canChat =
    balance?.currentTier === "pro" || balance?.currentTier === "elite";
  const hasCredits = balance?.totalAvailable && balance.totalAvailable > 0;

  return (
    <div className="h-[calc(100vh-12rem)]">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <div className="w-12 h-12 bg-linear-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center">
            <Brain className="w-6 h-6 text-white" />
          </div>
          Business Brain
        </h1>
        <p className="mt-2 text-gray-600">
          Your AI business advisor - get strategic insights and solutions
        </p>
      </div>

      {/* Tier check */}
      {!canChat && (
        <UpgradePrompt
          currentTier={balance?.currentTier || "free"}
          creditsRemaining={balance?.totalAvailable || 0}
          variant="card"
          feature="Business Brain"
        />
      )}

      {canChat && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm h-[calc(100%-5rem)] flex overflow-hidden">
          {/* Sidebar */}
          <div className="w-64 border-r border-gray-100 flex flex-col bg-gray-50">
            <div className="p-4">
              <Button
                onClick={startNewConversation}
                className="w-full bg-linear-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Chat
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {conversations.length === 0 ? (
                <div className="text-center py-8 px-4">
                  <MessageSquare className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No conversations yet</p>
                </div>
              ) : (
                <div className="space-y-1 p-2">
                  {conversations.map((convo) => (
                    <button
                      key={convo.id}
                      onClick={() => setActiveConversation(convo)}
                      className={`w-full group flex items-center justify-between px-3 py-2 rounded-lg text-left transition-colors ${
                        activeConversation?.id === convo.id
                          ? "bg-blue-100 text-blue-700"
                          : "hover:bg-gray-100"
                      }`}
                    >
                      <span className="text-sm truncate flex-1">
                        {convo.title}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteConversation(convo.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 flex flex-col">
            {!activeConversation ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-20 h-20 bg-linear-to-br from-blue-100 to-cyan-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <Brain className="w-10 h-10 text-blue-600" />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900 mb-2">
                    Start a Conversation
                  </h2>
                  <p className="text-gray-600 max-w-md mb-6">
                    Ask me anything about your business - strategy, marketing,
                    operations, growth, or challenges you're facing.
                  </p>
                  <Button
                    onClick={startNewConversation}
                    className="bg-linear-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    New Conversation
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {activeConversation.messages.length === 0 && (
                    <div className="text-center py-12">
                      <p className="text-gray-500">
                        Ask me anything about your business!
                      </p>
                    </div>
                  )}

                  {activeConversation.messages.map((message) => (
                    <motion.div
                      key={message.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex gap-3 ${
                        message.role === "user" ? "justify-end" : ""
                      }`}
                    >
                      {message.role === "assistant" && (
                        <div className="w-8 h-8 bg-linear-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shrink-0">
                          <Brain className="w-4 h-4 text-white" />
                        </div>
                      )}
                      <div
                        className={`max-w-[70%] px-4 py-3 rounded-2xl ${
                          message.role === "user"
                            ? "bg-blue-600 text-white rounded-br-md"
                            : "bg-gray-100 text-gray-900 rounded-bl-md"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      </div>
                      {message.role === "user" && (
                        <div className="w-8 h-8 bg-gray-200 rounded-lg flex items-center justify-center shrink-0">
                          <User className="w-4 h-4 text-gray-600" />
                        </div>
                      )}
                    </motion.div>
                  ))}

                  {isThinking && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex gap-3"
                    >
                      <div className="w-8 h-8 bg-linear-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center shrink-0">
                        <Brain className="w-4 h-4 text-white" />
                      </div>
                      <div className="bg-gray-100 text-gray-900 px-4 py-3 rounded-2xl rounded-bl-md">
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Thinking...</span>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-gray-100">
                  {!hasCredits && (
                    <div className="mb-3 px-4 py-2 bg-amber-50 text-amber-700 text-sm rounded-xl">
                      You're out of credits. Purchase more to continue chatting.
                    </div>
                  )}
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && !e.shiftKey && handleSend()
                      }
                      placeholder="Ask about strategy, marketing, operations..."
                      className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                      disabled={isThinking || !hasCredits}
                    />
                    <Button
                      onClick={handleSend}
                      disabled={!input.trim() || isThinking || !hasCredits}
                      className="bg-linear-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl px-6"
                    >
                      {isThinking ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Send className="w-5 h-5" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 text-center mt-2">
                    Each message uses 1 credit
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
