import { Server } from "socket.io";
import http from "http";

let io: Server | null = null;

/** Attach Socket.IO to the HTTP server. Clients join business/branch/user rooms to receive live updates. */
export function initSocket(server: http.Server): Server {
  io = new Server(server, { cors: { origin: true, credentials: true } });
  io.on("connection", (socket) => {
    socket.on("join", (p: { businessId?: string; branchId?: string; userId?: string }) => {
      if (p.businessId) socket.join(`biz:${p.businessId}`);
      if (p.branchId) socket.join(`branch:${p.branchId}`);
      if (p.userId) socket.join(`user:${p.userId}`);
    });
  });
  return io;
}

/** Test seam: inject a fake io. */
export function setIO(instance: Pick<Server, "to"> | null) {
  io = instance as Server | null;
}
export const getIO = () => io;

export function emitToBusiness(businessId: unknown, event: string, payload: unknown) {
  io?.to(`biz:${String(businessId)}`).emit(event, payload);
}
export function emitToBranch(branchId: unknown, event: string, payload: unknown) {
  io?.to(`branch:${String(branchId)}`).emit(event, payload);
}
export function emitToUser(userId: unknown, event: string, payload: unknown) {
  io?.to(`user:${String(userId)}`).emit(event, payload);
}

/** Broadcast an appointment change to the owning business and branch dashboards. */
export function emitAppointment(type: string, appt: { businessId: unknown; branchId: unknown; _id?: unknown }) {
  emitToBusiness(appt.businessId, "appointment", { type, appointmentId: appt._id, branchId: appt.branchId });
  emitToBranch(appt.branchId, "appointment", { type, appointmentId: appt._id });
}
