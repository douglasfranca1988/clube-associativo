import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth } from "../middleware/auth";
import { z } from "zod";

const prisma = new PrismaClient();
const router = Router();

const createSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  capacity: z.number().int().optional(),
  basePrice: z.number().optional()
});

router.get("/", requireAuth, async (req, res) => {
  const venues = await prisma.venue.findMany();
  res.json(venues);
});

router.post("/", requireAuth, async (req, res, next) => {
  try {
    const payload = createSchema.parse(req.body);
    const v = await prisma.venue.create({ data: payload });
    res.status(201).json(v);
  } catch (err) {
    next(err);
  }
});

export default router;
