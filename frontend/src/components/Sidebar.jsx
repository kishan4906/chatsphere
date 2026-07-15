import { useState } from "react";
import client from "../api/client.js";

function roomLabel(room, currentUserId) {
  if (room.type === "group") return room.name;
  const other = room.members.find((m) => m._id !== currentUserId);
  return other?.username || "Unknown";
}

function roomAvatarLetter(room, currentUserId) {
  return roomLabel(room, currentUserId)?.[0]?.toUpperCase() || "?";
}

export default function Sidebar({ rooms, activeRoomId, onSelectRoom, currentUser, allUsers, onStartDm, onCreateGroup, unreadCounts }) {
  const [showNewChat, setShowNewChat] = useState(false);
  const [mode, setMode] = useState("dm"); // "dm" | "group"
  const [groupName, setGroupName] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState([]);

  function toggleSelected(userId) {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  }

  function submitGroup() {
    if (!groupName.trim() || selectedUserIds.length === 0) return;
    onCreateGroup(groupName.trim(), selectedUserIds);
    setGroupName("");
    setSelectedUserIds([]);
    setShowNewChat(false);
  }

  return (
    <div style={styles.wrap}>
      <div style={styles.header}>
        <span style={styles.brand}>ChatSphere</span>
        <button style={styles.newBtn} onClick={() => setShowNewChat((v) => !v)} title="Start a new chat">
          +
        </button>
      </div>

      {showNewChat && (
        <div style={styles.newChatPanel}>
          <div style={styles.modeTabs}>
            <button
              style={{ ...styles.modeTab, ...(mode === "dm" ? styles.modeTabActive : {}) }}
              onClick={() => setMode("dm")}
            >
              Direct message
            </button>
            <button
              style={{ ...styles.modeTab, ...(mode === "group" ? styles.modeTabActive : {}) }}
              onClick={() => setMode("group")}
            >
              Group
            </button>
          </div>

          {mode === "group" && (
            <input
              style={styles.groupNameInput}
              placeholder="Group name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />
          )}

          {allUsers.length === 0 && <p style={{ color: "var(--text-dim)", fontSize: 13, padding: "0 8px" }}>No other users yet.</p>}

          {allUsers.map((u) => (
            <button
              key={u._id}
              style={styles.userRow}
              onClick={() => {
                if (mode === "dm") {
                  onStartDm(u._id);
                  setShowNewChat(false);
                } else {
                  toggleSelected(u._id);
                }
              }}
            >
              {mode === "group" && (
                <input type="checkbox" readOnly checked={selectedUserIds.includes(u._id)} style={{ pointerEvents: "none" }} />
              )}
              <span style={{ ...styles.dot, background: u.isOnline ? "var(--online)" : "var(--text-dim)" }} />
              {u.username}
            </button>
          ))}

          {mode === "group" && (
            <button style={styles.createGroupBtn} onClick={submitGroup} disabled={!groupName.trim() || selectedUserIds.length === 0}>
              Create group
            </button>
          )}
        </div>
      )}

      <div style={styles.roomList}>
        {rooms.map((room) => {
          const label = roomLabel(room, currentUser.id);
          const isActive = room._id === activeRoomId;
          const isGroup = room.type === "group";
          const otherMember = !isGroup && room.members.find((m) => m._id !== currentUser.id);
          const unread = unreadCounts?.[room._id] || 0;

          return (
            <button
              key={room._id}
              onClick={() => onSelectRoom(room)}
              style={{ ...styles.roomRow, background: isActive ? "var(--accent-soft)" : "transparent" }}
            >
              <div style={styles.avatar}>{roomAvatarLetter(room, currentUser.id)}</div>
              <div style={{ flex: 1, textAlign: "left", minWidth: 0 }}>
                <div style={{ fontSize: 14.5, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {label}
                </div>
                {!isGroup && (
                  <div style={{ fontSize: 12, color: "var(--text-dim)" }}>
                    {otherMember?.isOnline ? "online" : "offline"}
                  </div>
                )}
              </div>
              {unread > 0 && <span style={styles.unreadBadge}>{unread}</span>}
            </button>
          );
        })}
        {rooms.length === 0 && (
          <p style={{ color: "var(--text-dim)", fontSize: 13, padding: "0 16px" }}>
            No conversations yet — click + to start one.
          </p>
        )}
      </div>
    </div>
  );
}

const styles = {
  wrap: {
    width: 280,
    background: "var(--bg-sidebar)",
    borderRight: "1px solid var(--border)",
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "18px 18px 12px",
  },
  brand: { fontFamily: "var(--display)", fontSize: 19, fontWeight: 600 },
  newBtn: {
    width: 28,
    height: 28,
    borderRadius: "50%",
    background: "var(--accent)",
    color: "#1a1210",
    border: "none",
    fontSize: 16,
    fontWeight: 700,
    lineHeight: "28px",
  },
  newChatPanel: {
    padding: "8px 12px",
    borderBottom: "1px solid var(--border)",
    marginBottom: 6,
  },
  newChatLabel: { fontSize: 12, color: "var(--text-dim)", padding: "4px 8px" },
  modeTabs: { display: "flex", gap: 6, padding: "4px 8px 8px" },
  modeTab: {
    flex: 1,
    background: "var(--bg)",
    border: "1px solid var(--border)",
    color: "var(--text-dim)",
    borderRadius: 8,
    padding: "6px 0",
    fontSize: 12.5,
  },
  modeTabActive: {
    background: "var(--accent-soft)",
    color: "var(--accent)",
    borderColor: "var(--accent)",
  },
  groupNameInput: {
    width: "calc(100% - 16px)",
    margin: "0 8px 8px",
    background: "var(--bg)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    padding: "8px 10px",
    color: "var(--text)",
    fontSize: 13,
  },
  createGroupBtn: {
    width: "calc(100% - 16px)",
    margin: "8px 8px 4px",
    background: "var(--accent)",
    color: "#1a1210",
    border: "none",
    borderRadius: 8,
    padding: "9px 0",
    fontWeight: 600,
    fontSize: 13,
  },
  userRow: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    width: "100%",
    background: "none",
    border: "none",
    color: "var(--text)",
    padding: "8px 8px",
    borderRadius: 8,
    fontSize: 14,
    textAlign: "left",
  },
  dot: { width: 8, height: 8, borderRadius: "50%", flexShrink: 0 },
  roomList: { flex: 1, overflowY: "auto", padding: "0 8px" },
  roomRow: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    width: "100%",
    background: "transparent",
    border: "none",
    padding: "9px 8px",
    borderRadius: 10,
    marginBottom: 2,
    color: "var(--text)",
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: "50%",
    background: "var(--bubble-received)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "var(--display)",
    fontWeight: 600,
    flexShrink: 0,
  },
  unreadBadge: {
    background: "var(--accent)",
    color: "#1a1210",
    fontSize: 11,
    fontWeight: 700,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0 5px",
  },
};
