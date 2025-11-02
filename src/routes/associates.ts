import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { z } from "zod";

const prisma = new PrismaClient();
const router = Router();

// List associates
router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const { q, status, page = "1", perPage = "20" } = req.query as any;
  const where: any = {};
  if (status) where.status = status;
  if (q) where.fullName = { contains: q, mode: "insensitive" };

  const pageNum = parseInt(page);
  const per = parseInt(perPage);
  const associates = await prisma.associate.findMany({
    where,
    skip: (pageNum - 1) * per,
    take: per,
    orderBy: { fullName: "asc" }
  });
  res.json({ data: associates });
});

const createSchema = z.object({
  fullName: z.string().min(1),
  email: z.string().email().optional(),
  cpfOrCnpj: z.string().optional(),
  phone: z.string().optional()
});

router.post("/", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const payload = createSchema.parse(req.body);
    const assoc = await prisma.associate.create({ data: payload });
    res.status(201).json(assoc);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const assoc = await prisma.associate.findUnique({
    where: { id },
    include: { dependents: true, payments: true, events: true }
  });
  if (!assoc) return res.status(404).json({ error: "Associate not found" });
  res.json(assoc);
});

router.put("/:id", requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const data = req.body;
  const updated = await prisma.associate.update({ where: { id }, data });
  res.json(updated);
});

router.delete("/:id", requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params;
  // soft-delete: mark status cancelled
  const updated = await prisma.associate.update({ where: { id }, data: { status: "cancelled" } });
  res.json({ ok: true, associate: updated });
});

export default router;
