import type { NextFunction, Request, Response } from "express";

import { prisma } from "./db";

export type Role = "employee" | "manager" | "finance";

export type User = {
  id: string;
  email: string;
  role: Role;
  orgId: string;
};

export type AuthenticatedRequest = Request & { user?: User };

const tokens = new Map<string, User>();

const randomToken = () =>
  `tok_${Math.random().toString(16).slice(2)}_${Date.now()}`;

export async function loginWithEmail(
  email: string,
): Promise<{ token: string; user: User }> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (!user) {
    throw new Error("User not found");
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: user.id },
  });
  if (!membership) {
    throw new Error("User not in org");
  }

  const sessionUser: User = {
    id: user.id,
    email: user.email,
    role: membership.role as Role,
    orgId: membership.orgId,
  };

  const token = randomToken();
  await prisma.session.create({
    data: {
      id: `ses_${Date.now()}`,
      userId: user.id,
      orgId: membership.orgId,
      token,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
    },
  });

  tokens.set(token, sessionUser);
  return { token, user: sessionUser };
}

export async function createSessionForUser(input: {
  userId: string;
  orgId: string;
}): Promise<{ token: string; user: User }> {
  const user = await prisma.user.findUnique({ where: { id: input.userId } });
  if (!user) {
    throw new Error("User not found");
  }

  const membership = await prisma.membership.findFirst({
    where: { userId: input.userId, orgId: input.orgId },
  });
  if (!membership) {
    throw new Error("User not in org");
  }

  const sessionUser: User = {
    id: user.id,
    email: user.email,
    role: membership.role as Role,
    orgId: membership.orgId,
  };

  const token = randomToken();
  await prisma.session.create({
    data: {
      id: `ses_${Date.now()}`,
      userId: user.id,
      orgId: membership.orgId,
      token,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
    },
  });

  tokens.set(token, sessionUser);
  return { token, user: sessionUser };
}

export async function refreshSession(
  token: string,
): Promise<{ token: string; user: User } | null> {
  const session = await prisma.session.findUnique({
    where: { token },
  });
  if (!session) return null;

  if (session.expiresAt < new Date()) {
    await prisma.session.delete({ where: { token } });
    return null;
  }

  const updated = await prisma.session.update({
    where: { token },
    data: { expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7) },
  });

  const user = await prisma.user.findUnique({
    where: { id: updated.userId },
  });
  if (!user) return null;

  const membership = await prisma.membership.findFirst({
    where: { userId: user.id, orgId: updated.orgId },
  });
  if (!membership) return null;

  const sessionUser: User = {
    id: user.id,
    email: user.email,
    role: membership.role as Role,
    orgId: updated.orgId,
  };

  tokens.set(token, sessionUser);
  return { token, user: sessionUser };
}

export async function getUserByToken(token: string): Promise<User | null> {
  const cached = tokens.get(token);
  if (cached) return cached;

  const session = await prisma.session.findUnique({
    where: { token },
  });
  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });
  if (!user) return null;

  const membership = await prisma.membership.findFirst({
    where: { userId: user.id, orgId: session.orgId },
  });
  if (!membership) return null;

  const sessionUser: User = {
    id: user.id,
    email: user.email,
    role: membership.role as Role,
    orgId: membership.orgId,
  };
  tokens.set(token, sessionUser);
  return sessionUser;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  const header = req.header("authorization") ?? "";
  const match = header.match(/^Bearer (.+)$/i);
  if (!match) {
    res.status(401).json({ error: "Missing Authorization bearer token" });
    return;
  }

  const token = match[1];
  const user = await getUserByToken(token);
  if (!user) {
    res.status(401).json({ error: "Invalid token" });
    return;
  }

  req.user = user;
  next();
}

export function requireRole(roles: Role[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Not authenticated" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }
    next();
  };
}

