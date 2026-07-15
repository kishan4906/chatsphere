import { useEffect, useRef, useState } from "react";
import client from "../api/client.js";
import MessageBubble from "./MessageBubble.jsx";

const TYPING_STOP_DELAY_MS = 1500;

export default function ChatWindow({ room, currentUser, socket, messages, setMessages, typingUsers }) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  useEffect(() => {
    if (!socket) return;
    const unreadFromOthers = messages.filter(
      (m) => m.sender?._id !== currentUser.id && !m.readBy?.includes(currentUser.id)
    );
    unreadFromOthers.forEach((m) => {
      socket.emit("message:read", { roomId: room._id, messageId: m._id });
    });
  }, [messages, socket, room._id]);

  function handleDraftChange(e) {
    setDraft(e.target.value);
    if (!socket) return;
    socket.emit("typing:start", { roomId: room._id });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing:stop", { roomId: room._id });
    }, TYPING_STOP_DELAY_MS);
  }

  async function handleSend(attachment) {
    if (!draft.trim() && !attachment) return;
    if (!socket) return;
    setSending(true);
    socket.emit(
      "message:send",
      { roomId: room._id, content: draft.trim(), attachment },
      (res) => {
        setSending(false);
        if (res?.ok) setDraft("");
      }
    );
  }

  async function handleFilePick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);
    const { data } = await client.post("/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    handleSend({ url: data.url, type: data.type, originalName: data.originalName });
  }

  const otherTyping = Object.entries(typingUsers[room._id] || {}).filter(([, isTyping]) => isTyping);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ flex: 1, overflowY: "auto", padding: "20px 28px" }} ref={scrollRef}>
        {messages.map((m) => (
          <MessageBubble
            key={m._id}
            message={m}
            isOwn={m.sender?._id === currentUser.id}
            showReadReceipt={m.readBy?.length > 1}
          />
        ))}
        {otherTyping.length > 0 && (
          <p style={{ color: "var(--text-dim)", fontSize: 13, fontStyle: "italic" }}>typing…</p>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, padding: "14px 20px", borderTop: "1px solid var(--border)" }}>
        <button style={styles.attachBtn} onClick={() => fileInputRef.current?.click()} title="Attach a file">
          📎
        </button>
        <input ref={fileInputRef} type="file" style={{ display: "none" }} onChange={handleFilePick} />
        <input
          style={styles.input}
          placeholder="Type a message…"
          value={draft}
          onChange={handleDraftChange}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
        />
        <button style={styles.sendBtn} onClick={() => handleSend()} disabled={sending}>
          Send
        </button>
      </div>
    </div>
  );
}

const styles = {
  attachBtn: {
    background: "var(--bubble-received)",
    border: "none",
    borderRadius: 10,
    width: 42,
    fontSize: 16,
    color: "var(--text)",
  },
  input: {
    flex: 1,
    background: "var(--bubble-received)",
    border: "1px solid var(--border)",
    borderRadius: 10,
    padding: "11px 14px",
    color: "var(--text)",
    fontFamily: "var(--sans)",
    fontSize: 14.5,
  },
  sendBtn: {
    background: "var(--accent)",
    color: "#1a1210",
    border: "none",
    borderRadius: 10,
    padding: "0 20px",
    fontWeight: 600,
    fontSize: 14,
  },
};
