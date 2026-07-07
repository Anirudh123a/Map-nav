import { useEffect, useState } from "react";
import { getSocket } from "../services/socketService";

/** Exposes the singleton socket plus a live connection-status flag. */
export function useSocket() {
  const [connected, setConnected] = useState(false);
  const socket = getSocket();

  useEffect(() => {
    setConnected(socket.connected);
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
    };
  }, [socket]);

  return { socket, connected };
}
