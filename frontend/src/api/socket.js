import { io } from "socket.io-client";

// A single shared socket instance rather than one per component. Connecting
// is deferred until connectSocket() is called explicitly (after login),
// since the connection needs a valid JWT to pass Socket.io's auth
// middleware on the server.
let socket = null;

export function connectSocket() {
  const token = localStorage.getItem("cs_token");
  if (!token) return null;

  if (socket?.connected) return socket;

  socket = io("/", {
    auth: { token },
    autoConnect: true,
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
