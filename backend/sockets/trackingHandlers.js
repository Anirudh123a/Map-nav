import { store } from "../store/memoryStore.js";
import { tripRepo } from "../store/tripRepo.js";

/**
 * Room naming convention:
 *  - `trip:<tripId>`   -> driver + customer(s) watching one active trip
 *  - `driver:<driverId>` -> a single driver's own private channel
 */

export function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    console.log(`[socket] connected: ${socket.id}`);

    let currentDriverId = null;
    let currentTripId = null;

    // ---------- Driver goes online ----------
    socket.on("driver:join", ({ driverId }, ack) => {
      if (!driverId) return ack?.({ ok: false, error: "driverId required" });
      currentDriverId = driverId;
      socket.join(`driver:${driverId}`);
      store.upsertDriver(driverId, { socketId: socket.id, status: "online" });
      io.emit("driver:status", { driverId, status: "online" });
      ack?.({ ok: true });
    });

    // ---------- Driver starts a trip ----------
    socket.on("trip:start", async ({ tripId, driverId, customerId, origin, destination, route }, ack) => {
      try {
        const trip = await tripRepo.create({
          id: tripId,
          driverId,
          customerId,
          origin,
          destination,
          routeGeometry: route?.geometry || null,
          distanceMeters: route?.distanceMeters || null,
          durationSeconds: route?.durationSeconds || null,
          status: "in_progress",
          startedAt: new Date().toISOString(),
        });
        currentTripId = tripId;
        socket.join(`trip:${tripId}`);
        store.upsertDriver(driverId, { tripId, status: "on_trip" });
        io.to(`trip:${tripId}`).emit("trip:started", trip);
        ack?.({ ok: true, trip });
      } catch (err) {
        console.error("[socket] trip:start error", err);
        ack?.({ ok: false, error: "failed to start trip" });
      }
    });

    // ---------- Customer subscribes to a trip ----------
    socket.on("trip:subscribe", ({ tripId }, ack) => {
      if (!tripId) return ack?.({ ok: false, error: "tripId required" });
      socket.join(`trip:${tripId}`);
      ack?.({ ok: true });
    });

    // ---------- Driver sends a live GPS update (throttled to ~1/sec client-side) ----------
    socket.on("driver:location", ({ driverId, tripId, lat, lng, heading, speed, accuracy, timestamp }) => {
      if (!driverId || lat == null || lng == null) return;
      store.upsertDriver(driverId, {
        location: { lat, lng, heading, speed, accuracy, timestamp },
        status: "on_trip",
      });
      const payload = { driverId, tripId, lat, lng, heading, speed, accuracy, timestamp };
      if (tripId) {
        io.to(`trip:${tripId}`).emit("driver:location", payload);
      } else {
        io.to(`driver:${driverId}`).emit("driver:location", payload);
      }
    });

    // ---------- Driver pushes ETA / remaining-distance updates ----------
    socket.on("trip:progress", ({ tripId, remainingDistanceMeters, remainingSeconds, etaTimestamp }) => {
      if (!tripId) return;
      io.to(`trip:${tripId}`).emit("trip:progress", {
        tripId,
        remainingDistanceMeters,
        remainingSeconds,
        etaTimestamp,
      });
    });

    // ---------- Trip status changes (arrived, delivered, cancelled, etc.) ----------
    socket.on("trip:status", async ({ tripId, status }, ack) => {
      try {
        const patch = { status };
        if (status === "completed") patch.completedAt = new Date().toISOString();
        const trip = await tripRepo.update(tripId, patch);
        io.to(`trip:${tripId}`).emit("trip:status", { tripId, status });
        if (status === "completed" || status === "cancelled") {
          const driverId = trip?.driverId;
          if (driverId) store.upsertDriver(driverId, { status: "online", tripId: null });
        }
        ack?.({ ok: true, trip });
      } catch (err) {
        console.error("[socket] trip:status error", err);
        ack?.({ ok: false, error: "failed to update trip status" });
      }
    });

    // ---------- Cleanup ----------
    socket.on("disconnect", () => {
      console.log(`[socket] disconnected: ${socket.id}`);
      if (currentDriverId) {
        store.upsertDriver(currentDriverId, { status: "offline" });
        io.emit("driver:status", { driverId: currentDriverId, status: "offline" });
      }
    });
  });
}
