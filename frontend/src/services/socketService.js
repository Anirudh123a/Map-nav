import { io } from "socket.io-client";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

let socket = null;

/** Returns a singleton socket connection, creating it lazily on first use. */
export function getSocket() {
  if (!socket) {
    socket = io(API_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 800,
      reconnectionDelayMax: 5000,
    });
  }
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}

/** Promise-wrapped emit with server ack, so callers can await + try/catch. */
export function emitWithAck(event, payload, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const s = getSocket();
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${event}" ack`)), timeoutMs);
    s.emit(event, payload, (response) => {
      clearTimeout(timer);
      if (response?.ok === false) reject(new Error(response.error || `${event} failed`));
      else resolve(response);
    });
  });
}
