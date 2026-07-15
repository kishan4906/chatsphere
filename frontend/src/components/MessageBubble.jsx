function formatTime(dateStr) {
  return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageBubble({ message, isOwn, showReadReceipt }) {
  return (
    <div style={{ display: "flex", justifyContent: isOwn ? "flex-end" : "flex-start", marginBottom: 10 }}>
      <div style={{ maxWidth: "68%" }}>
        {!isOwn && (
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginBottom: 3, marginLeft: 4 }}>
            {message.sender?.username}
          </div>
        )}
        <div
          style={{
            background: isOwn ? "var(--accent)" : "var(--bubble-received)",
            color: isOwn ? "#1a1210" : "var(--text)",
            padding: "9px 13px",
            borderRadius: isOwn ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
            fontSize: 14.5,
            lineHeight: 1.45,
            wordBreak: "break-word",
          }}
        >
          {message.attachment?.type === "image" && (
            <img
              src={message.attachment.url}
              alt={message.attachment.originalName}
              style={{ maxWidth: "100%", borderRadius: 8, marginBottom: message.content ? 6 : 0, display: "block" }}
            />
          )}
          {message.attachment?.type === "file" && (
            <a
              href={message.attachment.url}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "block",
                color: "inherit",
                textDecoration: "underline",
                marginBottom: message.content ? 6 : 0,
              }}
            >
              📎 {message.attachment.originalName}
            </a>
          )}
          {message.content}
        </div>
        <div
          style={{
            fontSize: 11,
            color: "var(--text-dim)",
            marginTop: 3,
            textAlign: isOwn ? "right" : "left",
            marginRight: isOwn ? 4 : 0,
            marginLeft: isOwn ? 0 : 4,
          }}
        >
          {formatTime(message.createdAt)}
          {isOwn && showReadReceipt && <span style={{ marginLeft: 5, color: "var(--online)" }}>✓✓ seen</span>}
        </div>
      </div>
    </div>
  );
}
