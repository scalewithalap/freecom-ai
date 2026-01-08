"use client";

import { useState, useRef } from "react";
import { Send, Paperclip, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PendingAttachment {
  id: string;
  fileName: string;
  uploading: boolean;
}

interface ChatInputProps {
  onSend: (content: string, attachmentIds?: string[]) => Promise<void>;
  onUpload?: (file: File) => Promise<string | null>;
  disabled?: boolean;
}

export function ChatInput({ onSend, onUpload, disabled }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() && attachments.length === 0) return;
    if (sending || attachments.some((a) => a.uploading)) return;

    setSending(true);
    try {
      const attachmentIds = attachments
        .map((a) => a.id)
        .filter((id) => id !== "");
      await onSend(
        message,
        attachmentIds.length > 0 ? attachmentIds : undefined
      );
      setMessage("");
      setAttachments([]);
    } finally {
      setSending(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUpload) return;

    // Add pending attachment
    const tempId = `temp_${Date.now()}`;
    setAttachments((prev) => [
      ...prev,
      { id: tempId, fileName: file.name, uploading: true },
    ]);

    // Upload file
    const attachmentId = await onUpload(file);

    if (attachmentId) {
      setAttachments((prev) =>
        prev.map((a) =>
          a.id === tempId ? { ...a, id: attachmentId, uploading: false } : a
        )
      );
    } else {
      setAttachments((prev) => prev.filter((a) => a.id !== tempId));
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  return (
    <div className="border-t border-gray-200 p-3">
      {/* Pending Attachments */}
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {attachments.map((att) => (
            <div
              key={att.id}
              className="flex items-center gap-1 bg-gray-100 px-2 py-1 rounded-full text-xs"
            >
              {att.uploading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Paperclip className="w-3 h-3" />
              )}
              <span className="max-w-[100px] truncate">{att.fileName}</span>
              {!att.uploading && (
                <button
                  onClick={() => removeAttachment(att.id)}
                  className="p-0.5 hover:bg-gray-200 rounded-full"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        {/* Attachment Button */}
        {onUpload && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
              accept="image/*,.pdf,.doc,.docx,.txt,.zip"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled || sending}
              className="p-2 text-gray-500 hover:text-zh-primary disabled:opacity-50"
            >
              <Paperclip className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Message Input */}
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type a message..."
          disabled={disabled || sending}
          className="flex-1 px-4 py-2 bg-gray-100 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-zh-primary disabled:opacity-50"
        />

        {/* Send Button */}
        <Button
          type="submit"
          disabled={
            disabled ||
            sending ||
            (!message.trim() && attachments.length === 0) ||
            attachments.some((a) => a.uploading)
          }
          className="p-2 bg-zh-primary hover:bg-purple-600 rounded-full w-10 h-10"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </Button>
      </form>
    </div>
  );
}
