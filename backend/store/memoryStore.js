/**
 * Lightweight in-memory store.
 * Used automatically whenever MONGODB_URI is not set, so the whole
 * project can run with zero external dependencies for local dev/demo.
 */

const trips = new Map(); // tripId -> trip object
const drivers = new Map(); // driverId -> { socketId, location, status, tripId }

export const store = {
  // ---- Trips ----
  createTrip(trip) {
    trips.set(trip.id, trip);
    return trip;
  },
  getTrip(id) {
    return trips.get(id) || null;
  },
  updateTrip(id, patch) {
    const existing = trips.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    trips.set(id, updated);
    return updated;
  },
  listTrips({ driverId, customerId, status } = {}) {
    return Array.from(trips.values()).filter((t) => {
      if (driverId && t.driverId !== driverId) return false;
      if (customerId && t.customerId !== customerId) return false;
      if (status && t.status !== status) return false;
      return true;
    });
  },
  deleteTrip(id) {
    return trips.delete(id);
  },

  // ---- Drivers ----
  upsertDriver(driverId, patch) {
    const existing = drivers.get(driverId) || {};
    const updated = { ...existing, ...patch, driverId, updatedAt: new Date().toISOString() };
    drivers.set(driverId, updated);
    return updated;
  },
  getDriver(driverId) {
    return drivers.get(driverId) || null;
  },
  removeDriver(driverId) {
    return drivers.delete(driverId);
  },
  listOnlineDrivers() {
    return Array.from(drivers.values()).filter((d) => d.status === "online");
  },
};
