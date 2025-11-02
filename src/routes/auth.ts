import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";

const prisma = new PrismaClient();
const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(1)
});

router.post("/register", async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const exist = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (exist) return res.status(409).json({ error: "Email already registered" });

    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await prisma.user.create({
      data: { email: parsed.email, passwordHash, fullName: parsed.fullName }
    });

    const accessToken = generateAccessToken(user.id);
    const refreshToken = await createRefreshToken(user.id);

    res.json({ user: { id: user.id, email: user.email, fullName: user.fullName }, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: parsed.email } });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(parsed.password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const accessToken = generateAccessToken(user.id);
    const refreshToken = await createRefreshToken(user.id);

    res.json({ user: { id: user.id, email: user.email, fullName: user.fullName }, accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
});

router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: "Missing refreshToken" });

  try {
    const secret = process.env.JWT_REFRESH_SECRET as string;
    const payload: any = jwt.verify(refreshToken, secret);

    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } });
    if (!stored || stored.revoked) return res.status(401).json({ error: "Invalid refresh token" });

    const accessToken = generateAccessToken(payload.sub);
    res.json({ accessToken });
  } catch (err) {
    console.error("Refresh token error", err);
    res.status(401).json({ error: "Invalid or expired refresh token" });
  }
});

router.post("/logout", async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: "Missing refreshToken" });
  await prisma.refreshToken.updateMany({ where: { token: refreshToken }, data: { revoked: true } });
  res.json({ ok: true });
});

/* helpers */
function generateAccessToken(userId: string) {
  const secret = process.env.JWT_ACCESS_SECRET as string;
  const expiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN || "15m";
  return jwt.sign({ sub: userId }, secret, { expiresIn });
}

async function createRefreshToken(userId: string) {
  const tokenSecret = process.env.JWT_REFRESH_SECRET as string;
  const expiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN || "30d";
  const token = jwt.sign({ sub: userId }, tokenSecret, { expiresIn });
  const decoded: any = jwt.decode(token) as any;
  await prisma.refreshToken.create({
    data: { token, userId, expiresAt: new Date(decoded.exp * 1000) }
  });
  return token;
}

export default router;
