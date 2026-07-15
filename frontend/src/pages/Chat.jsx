import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import client from "../api/client.js";
import { connectSocket, disconnectSocket } from "../api/socket.js";
import Sidebar from "../components/Sidebar.jsx";
import ChatWindow from "../components/ChatWindow.jsx";
import NotificationBell from "../components/NotificationBell.jsx";

export default function Chat() {
  const navigate = useNavigate();
  const currentUser = JSON.parse(localStorage.getItem("cs_user") || "null");

  const [socket, setSocket] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [messagesByRoom, setMessagesByRoom] = useState({});
  const [typingUsers, setTypingUsers] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [unreadCounts, setUnreadCounts] = useState({});

  useEffect(() => {
    if (!currentUser) {
      navigate("/login");
      return;
    }
    client.get("/rooms").then(({ data }) => setRooms(data));
    client.get("/auth/users").then(({ data }) => setAllUsers(data));

    const s = connectSocket();
    setSocket(s);
    return () => disconnectSocket();
  }, []);

  useEffect(() => {
    if (!socket) return;

    function onNewMessage(message) {
      setMessagesByRoom((prev) => ({
        ...prev,
        [message.room]: [...(prev[message.room] || []), message],
      }));
      setRooms((prev) => {
        const updated = prev.map((r) => (r._id === message.room ? { ...r, lastMessageAt: message.createdAt } : r));
        return updated.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
      });
      setActiveRoom((current) => {
        if (!current || current._id !== message.room) {
          setUnreadCounts((prev) => ({ ...prev, [message.room]: (prev[message.room] || 0) + 1 }));
        }
        return current;
      });
    }

    function onPresenceUpdate({ userId, isOnline }) {
      setRooms((prev) =>
        prev.map((r) => ({
          ...r,
          members: r.members.map((m) => (m._id === userId ? { ...m, isOnline } : m)),
        }))
      );
    }

    function onTypingUpdate({ roomId, userId, isTyping }) {
      setTypingUsers((prev) => ({
        ...prev,
        [roomId]: { ...prev[roomId], [userId]: isTyping },
      }));
    }

    function onNotificationNew(notif) {
      client.get("/notifications").then(({ data }) => setNotifications(data));
    }

    function onRoomCreated(room) {
      setRooms((prev) => (prev.some((r) => r._id === room._id) ? prev : [room, ...prev]));
      socket.emit("room:join", { roomId: room._id });
    }

    function onMessageReadUpdate({ messageId, userId }) {
      setMessagesByRoom((prev) => {
        const next = { ...prev };
        for (const roomId of Object.keys(next)) {
          next[roomId] = next[roomId].map((m) =>
            m._id === messageId && !m.readBy?.includes(userId)
              ? { ...m, readBy: [...(m.readBy || []), userId] }
              : m
          );
        }
        return next;
      });
    }

    socket.on("message:new", onNewMessage);
    socket.on("presence:update", onPresenceUpdate);
    socket.on("typing:update", onTypingUpdate);
    socket.on("notification:new", onNotificationNew);
    socket.on("room:created", onRoomCreated);
    socket.on("message:read-update", onMessageReadUpdate);

    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("presence:update", onPresenceUpdate);
      socket.off("typing:update", onTypingUpdate);
      socket.off("notification:new", onNotificationNew);
      socket.off("room:created", onRoomCreated);
      socket.off("message:read-update", onMessageReadUpdate);
    };
  }, [socket]);

  const selectRoom = useCallback(
    async (room) => {
      setActiveRoom(room);
      setUnreadCounts((prev) => ({ ...prev, [room._id]: 0 }));
      if (!messagesByRoom[room._id]) {
        const { data } = await client.get(`/messages/${room._id}`);
        setMessagesByRoom((prev) => ({ ...prev, [room._id]: data }));
      }
    },
    [messagesByRoom]
  );

  async function startDm(otherUserId) {
    const { data: room } = await client.post(`/rooms/dm/${otherUserId}`);
    setRooms((prev) => (prev.some((r) => r._id === room._id) ? prev : [room, ...prev]));
    selectRoom(room);
  }

  async function createGroup(name, memberIds) {
    const { data: room } = await client.post("/rooms/group", { name, memberIds });
    setRooms((prev) => (prev.some((r) => r._id === room._id) ? prev : [room, ...prev]));
    selectRoom(room);
  }

  function loadNotifications() {
    client.get("/notifications").then(({ data }) => setNotifications(data));
  }

  function markAllRead() {
    client.post("/notifications/read-all").then(() => {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    });
  }

  function logout() {
    disconnectSocket();
    localStorage.removeItem("cs_token");
    localStorage.removeItem("cs_user");
    navigate("/login");
  }

  if (!currentUser) return null;

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <Sidebar
        rooms={rooms}
        activeRoomId={activeRoom?._id}
        onSelectRoom={selectRoom}
        currentUser={currentUser}
        allUsers={allUsers}
        onStartDm={startDm}
        onCreateGroup={createGroup}
        unreadCounts={unreadCounts}
      />
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={topBarStyles.wrap}>
          <span style={topBarStyles.title}>
            {activeRoom
              ? activeRoom.type === "group"
                ? activeRoom.name
                : activeRoom.members.find((m) => m._id !== currentUser.id)?.username
              : "Select a conversation"}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <NotificationBell notifications={notifications} onOpen={loadNotifications} onMarkAllRead={markAllRead} />
            <span style={{ color: "var(--text-dim)", fontSize: 13 }}>{currentUser.username}</span>
            <button style={topBarStyles.logout} onClick={logout}>
              Log out
            </button>
          </div>
        </div>

        {activeRoom ? (
          <ChatWindow
            room={activeRoom}
            currentUser={currentUser}
            socket={socket}
            messages={messagesByRoom[activeRoom._id] || []}
            setMessages={setMessagesByRoom}
            typingUsers={typingUsers}
          />
        ) : (
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-dim)" }}>
            Pick a conversation from the sidebar, or start a new one.
          </div>
        )}
      </div>
    </div>
  );
}

const topBarStyles = {
  wrap: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "14px 24px",
    borderBottom: "1px solid var(--border)",
  },
  title: { fontFamily: "var(--display)", fontSize: 18, fontWeight: 600 },
  logout: {
    background: "none",
    border: "1px solid var(--border)",
    color: "var(--text-dim)",
    borderRadius: 8,
    padding: "6px 12px",
    fontSize: 13,
  },
};
