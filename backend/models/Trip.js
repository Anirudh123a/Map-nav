import mongoose from "mongoose";

const pointSchema = new mongoose.Schema(
  {
    lat: Number,
    lng: Number,
    address: String,
  },
  { _id: false }
);

const tripSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    driverId: { type: String, required: true, index: true },
    customerId: { type: String, required: true, index: true },
    origin: pointSchema,
    destination: pointSchema,
    status: {
      type: String,
      enum: ["created", "accepted", "in_progress", "completed", "cancelled"],
      default: "created",
    },
    distanceMeters: Number,
    durationSeconds: Number,
    routeGeometry: mongoose.Schema.Types.Mixed, // GeoJSON LineString from OpenRouteService
    startedAt: Date,
    completedAt: Date,
  },
  { timestamps: true }
);

export const Trip = mongoose.model("Trip", tripSchema);
