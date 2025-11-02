import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { z } from "zod";

const prisma = new PrismaClient();
const router = Router();

const createSchema = z.object({
  associateId: z.string().uuid().optional(),
  dependentId: z.string().uuid().optional(),
  amount: z.number().positive(),
  currency: z.string().optional(),
  method: z.string().optional(),
  reference: z.string().optional()
});

router.post("/", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const payload = createSchema.parse(req.body);
    const payment = await prisma.payment.create({
      data: {
        associateId: payload.associateId,
        dependentId: payload.dependentId,
        amount: payload.amount,
        currency: payload.currency || "BRL",
        method: payload.method,
        status: "completed",
        reference: payload.reference
      }
    });
    res.status(201).json(payment);
  } catch (err) {
    next(err);
  }
});

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const payments = await prisma.payment.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  res.json(payments);
});

export default router;
