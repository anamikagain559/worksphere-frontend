"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { getClientToken } from "@/lib/auth-utils";
import { PresenceUser } from "@/types";

interface SocketContextValue {
  socket: Socket | null;
  isConnected: boolean;
  presenceUsers: PresenceUser[];
  joinTenantRoom: (tenantId: string) => void;
  joinProjectRoom: (tenantId: string, projectId: string) => void;
  leaveProjectRoom: (tenantId: string, projectId: string) => void;
}

const SocketContext = createContext<SocketContextValue>({
  socket: null,
  isConnected: false,
  presenceUsers: [],
  joinTenantRoom: () => {},
  joinProjectRoom: () => {},
  leaveProjectRoom: () => {},
});

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000";

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [presenceUsers, setPresenceUsers] = useState<PresenceUser[]>([]);

  useEffect(() => {
    const token = getClientToken();
    const s = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      auth: { token: token || "" },
    });

    s.on("connect", () => setIsConnected(true));
    s.on("disconnect", () => setIsConnected(false));
    s.on("presence:update", (data: { users: PresenceUser[] }) => {
      setPresenceUsers(data.users || []);
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  const joinTenantRoom = (tenantId: string) => {
    socket?.emit("tenant:join", { tenantId });
  };

  const joinProjectRoom = (tenantId: string, projectId: string) => {
    socket?.emit("project:join", { tenantId, projectId });
  };

  const leaveProjectRoom = (tenantId: string, projectId: string) => {
    socket?.emit("project:leave", { tenantId, projectId });
    setPresenceUsers([]);
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        presenceUsers,
        joinTenantRoom,
        joinProjectRoom,
        leaveProjectRoom,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
