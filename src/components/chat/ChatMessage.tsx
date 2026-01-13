"use client";

import { useState } from "react";
import { Download, File, ImageIcon, Loader2 } from "lucide-react";

interface Attachment {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
}

interface Message {
  id: string;
  sender_type: "customer" | "admin";
  sender_name: string;
  content: string;
  created_at: string;
  support_attachments?: Attachment[];
}

interface ChatMessageProps {
  message: Message;
  isOwn: boolean;
  conversationId: string;
}

export function ChatMessage({
  message,
  isOwn,
  conversationId,
}: ChatMessageProps) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = async (attachment: Attachment) => {
    setDownloadingId(attachment.id);
    try {
      const res = await fetch(
        `/api/chat/${conversationId}/upload?attachmentId=${attachment.id}`
      );
      if (res.ok) {
        const data = await res.json();
        window.open(data.url, "_blank");
      }
    } catch (error) {
      console.error("Error downloading attachment:", error);
    } finally {
      setDownloadingId(null);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.startsWith("image/")) return <ImageIcon className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2 ${
          isOwn
            ? "bg-linear-to-r from-us-primary to-purple-600 text-white"
            : "bg-gray-100 text-gray-900"
        }`}
      >
        {!isOwn && (
          <p className="text-xs font-semibold mb-1 opacity-75">
            {message.sender_name}
          </p>
        )}
        <p className="text-sm whitespace-pre-wrap wrap-break-word">
          {message.content}
        </p>

        {/* Attachments */}
        {message.support_attachments &&
          message.support_attachments.length > 0 && (
            <div className="mt-2 space-y-1">
              {message.support_attachments.map((att) => (
                <button
                  key={att.id}
                  onClick={() => handleDownload(att)}
                  disabled={downloadingId === att.id}
                  className={`flex items-center gap-2 text-xs px-2 py-1 rounded ${
                    isOwn
                      ? "bg-white/20 hover:bg-white/30"
                      : "bg-gray-200 hover:bg-gray-300"
                  } transition-colors w-full`}
                >
                  {downloadingId === att.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      {getFileIcon(att.file_type)}
                      <span className="flex-1 truncate text-left">
                        {att.file_name}
                      </span>
                      <span className="text-[10px] opacity-75">
                        {formatFileSize(att.file_size)}
                      </span>
                      <Download className="w-3 h-3" />
                    </>
                  )}
                </button>
              ))}
            </div>
          )}

        <p
          className={`text-[10px] mt-1 ${
            isOwn ? "text-white/75" : "text-gray-500"
          }`}
        >
          {formatTime(message.created_at)}
        </p>
      </div>
    </div>
  );
}
