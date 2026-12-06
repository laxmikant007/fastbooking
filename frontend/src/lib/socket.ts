"use client";
import { io, Socket } from "socket.io-client";
import { API_URL } from "./api";

let socket: Socket | null = null;

/** Shared Socket.IO client (connects to the API origin). */
export function getSocket(): Socket {
  if (!socket) {
    const origin = API_URL.replace(/\/api$/, "");
    socket = io(origin, { transports: ["websocket", "polling"], autoConnect: true });
  }
  return socket;
}

export function joinRooms(rooms: { businessId?: string; branchId?: string; userId?: string }) {
  getSocket().emit("join", rooms);
}
