import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import { connectDatabase } from "./store/tripRepo.js";
import { tripsRouter } from "./routes/trips.js";
import { registerSocketHandlers } from "./sockets/trackingHandlers.js";
import { store } from "./store/memoryStore.js";

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",");

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.get("/api/drivers/online", (req, res) => {
  res.json({ drivers: store.listOnlineDrivers() });
});

app.use("/api/trips", tripsRouter);

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN, methods: ["GET", "POST"] },
});

registerSocketHandlers(io);

await connectDatabase();

httpServer.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`);
});
