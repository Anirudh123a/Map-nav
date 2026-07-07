import mongoose from "mongoose";
import { Trip } from "../models/Trip.js";
import { store } from "../store/memoryStore.js";

export const usingMongo = () => mongoose.connection.readyState === 1;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log("[db] MONGODB_URI not set — using in-memory store (no persistence).");
    return;
  }
  try {
    await mongoose.connect(uri);
    console.log("[db] Connected to MongoDB.");
  } catch (err) {
    console.error("[db] Failed to connect to MongoDB, falling back to in-memory store:", err.message);
  }
}

export const tripRepo = {
  async create(trip) {
    if (usingMongo()) return (await Trip.create(trip)).toObject();
    return store.createTrip(trip);
  },
  async get(id) {
    if (usingMongo()) return Trip.findOne({ id }).lean();
    return store.getTrip(id);
  },
  async update(id, patch) {
    if (usingMongo()) return Trip.findOneAndUpdate({ id }, patch, { new: true }).lean();
    return store.updateTrip(id, patch);
  },
  async list(filter) {
    if (usingMongo()) return Trip.find(filter).sort({ createdAt: -1 }).lean();
    return store.listTrips(filter);
  },
};
