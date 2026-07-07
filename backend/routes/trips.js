import { Router } from "express";
import { tripRepo } from "../store/tripRepo.js";

export const tripsRouter = Router();

// GET /api/trips?driverId=&customerId=&status=
tripsRouter.get("/", async (req, res) => {
  const { driverId, customerId, status } = req.query;
  const trips = await tripRepo.list({ driverId, customerId, status });
  res.json({ trips });
});

// GET /api/trips/:id
tripsRouter.get("/:id", async (req, res) => {
  const trip = await tripRepo.get(req.params.id);
  if (!trip) return res.status(404).json({ error: "trip not found" });
  res.json({ trip });
});
