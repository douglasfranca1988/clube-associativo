import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAuth, AuthRequest } from "../middleware/auth";
import { z } from "zod";

const prisma = new PrismaClient();
const router = Router();

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  eventTypeId: z.string().uuid().optional(),
  venueId: z.string().uuid().optional(),
  associateId: z.string().uuid().optional(),
  organizerId: z.string().uuid().optional(),
  startAt: z.string(),
  endAt: z.string(),
  price: z.number().optional()
});

// List events by range (for calendar)
router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const { start, end } = req.query as any;
  const where: any = {};
  if (start && end) {
    where.AND = [
      { startAt: { gte: new Date(start) } },
      { endAt: { lte: new Date(end) } }
    ];
  }
  const events = await prisma.event.findMany({ where, orderBy: { startAt: "asc" } });
  res.json(events);
});

router.post("/", requireAuth, async (req: AuthRequest, res, next) => {
  try {
    const payload = createSchema.parse(req.body);
    const start = new Date(payload.startAt);
    const end = new Date(payload.endAt);
    if (end <= start) return res.status(400).json({ error: "endAt must be after startAt" });

    // Basic overlap check for same venue
    if (payload.venueId) {
      const overlapping = await prisma.event.findFirst({
        where: {
          venueId: payload.venueId,
          AND: [
            { startAt: { lt: end } },
            { endAt: { gt: start } },
            { status: { not: "cancelled" } }
          ]
        }
      });
      if (overlapping) {
        return res.status(409).json({ error: "Venue is already booked in the selected period", overlapping });
      }
    }

    const durationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);

    const event = await prisma.event.create({
      data: {
        title: payload.title,
        description: payload.description,
        eventTypeId: payload.eventTypeId,
        venueId: payload.venueId,
        associateId: payload.associateId,
        organizerId: req.user?.id || payload.organizerId,
        startAt: start,
        endAt: end,
        durationMinutes,
        price: payload.price || 0
      }
    });

    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
});

router.get("/:id", requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const evt = await prisma.event.findUnique({ where: { id } });
  if (!evt) return res.status(404).json({ error: "Event not found" });
  res.json(evt);
});

router.put("/:id/cancel", requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updated = await prisma.event.update({ where: { id }, data: { status: "cancelled" } });
  res.json(updated);
});

export default router;
