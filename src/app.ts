import express from "express";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import { PrismaClient } from "@prisma/client";
import authRoutes from "./routes/auth";
import associatesRoutes from "./routes/associates";
import venuesRoutes from "./routes/venues";
import eventsRoutes from "./routes/events";
import paymentsRoutes from "./routes/payments";

declare global {
  var prisma: PrismaClient | undefined;
}

const prisma = global.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") global.prisma = prisma;

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/", (req, res) => res.json({ ok: true, version: "0.1.0" }));

app.use("/api/auth", authRoutes);
app.use("/api/associates", associatesRoutes);
app.use("/api/venues", venuesRoutes);
app.use("/api/events", eventsRoutes);
app.use("/api/payments", paymentsRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: err?.message || "Internal server error" });
});

export default app;
