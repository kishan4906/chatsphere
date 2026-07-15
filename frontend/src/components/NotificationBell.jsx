import { useState } from "react";

export default function NotificationBell({ notifications, onOpen, onMarkAllRead }) {
  const [open, setOpen] = useState(false);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div style={{ position: "relative" }}>
      <button
        style={styles.bell}
        onClick={() => {
          setOpen((v) => !v);
          if (!open) onOpen?.();
        }}
      >
        🔔
        {unreadCount > 0 && <span style={styles.badge}>{unreadCount > 9 ? "9+" : unreadCount}</span>}
      </button>

      {open && (
        <div style={styles.dropdown}>
          <div style={styles.dropdownHeader}>
            <span style={{ fontWeight: 600, fontSize: 14 }}>Notifications</span>
            {unreadCount > 0 && (
              <button style={styles.markRead} onClick={onMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 && (
            <p style={{ color: "var(--text-dim)", fontSize: 13, padding: "12px 14px" }}>No notifications yet.</p>
          )}
          {notifications.slice(0, 15).map((n) => (
            <div key={n._id} style={{ ...styles.item, opacity: n.read ? 0.55 : 1 }}>
              <strong>{n.message?.sender?.username || "Someone"}</strong> sent a message
              {n.message?.content ? `: "${n.message.content.slice(0, 40)}"` : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  bell: {
    position: "relative",
    background: "none",
    border: "none",
    fontSize: 18,
    color: "var(--text)",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -6,
    background: "var(--accent)",
    color: "#1a1210",
    fontSize: 10,
    fontWeight: 700,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0 3px",
  },
  dropdown: {
    position: "absolute",
    right: 0,
    top: 32,
    width: 300,
    maxHeight: 360,
    overflowY: "auto",
    background: "var(--bg-raised)",
    border: "1px solid var(--border)",
    borderRadius: 12,
    zIndex: 20,
    boxShadow: "0 12px 32px rgba(0,0,0,0.4)",
  },
  dropdownHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 14px",
    borderBottom: "1px solid var(--border)",
  },
  markRead: {
    background: "none",
    border: "none",
    color: "var(--accent)",
    fontSize: 12,
  },
  item: {
    padding: "10px 14px",
    fontSize: 13,
    borderBottom: "1px solid var(--border)",
    lineHeight: 1.4,
  },
};
