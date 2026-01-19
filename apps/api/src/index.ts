import cors from "cors";
import express from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import type { AuthenticatedRequest } from "./auth";
import {
  createSessionForUser,
  loginWithEmail,
  refreshSession,
  requireAuth,
  requireRole,
} from "./auth";
import { toAuditCsv } from "./domain/audit-export";
import { prisma } from "./db";
import {
  POLICY_FLAGS,
  deriveCompliance,
  routeApprovalRole,
} from "./domain/policy-engine";
import { deriveMatchStatus } from "./domain/receipt-lifecycle";

const TransactionSchema = z.object({
  id: z.string(),
  merchant: z.string(),
  amount: z.number(),
  currency: z.string(),
  occurredAt: z.string(),
  memo: z.string().nullable(),
  status: z.enum([
    "pending",
    "cleared",
    "requires_receipt",
    "needs_approval",
    "approved",
  ]),
  category: z.string(),
  hasReceipt: z.boolean(),
  policyFlags: z.array(z.string()),
  approvalRequired: z.boolean(),
});

const ReceiptSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  uploadedAt: z.string(),
  matchedTransactionId: z.string().nullable(),
  extractedText: z.string(),
  extractionStatus: z.enum(["pending", "complete"]),
  matchStatus: z.enum(["unmatched", "suggested", "matched"]),
  matchScore: z
    .object({
      total: z.number(),
      amountScore: z.number(),
      dateScore: z.number(),
      merchantScore: z.number(),
      reason: z.string(),
    })
    .nullable(),
});

const ApprovalSchema = z.object({
  id: z.string(),
  transactionId: z.string(),
  state: z.enum(["pending", "approved", "denied", "needs_info"]),
  reviewerId: z.string(),
  requiredRole: z.enum(["manager", "finance"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  comments: z.array(z.string()),
});

const AuditEventSchema = z.object({
  id: z.string(),
  actorId: z.string(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  timestamp: z.string(),
  metadata: z.record(z.string(), z.string()).optional(),
});

const PolicySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["max_spend", "category_block", "memo_required"]),
  params: z.record(z.string(), z.string()),
  active: z.boolean(),
  createdAt: z.string(),
});

const NotificationSchema = z.object({
  id: z.string(),
  type: z.enum(["info", "warning"]),
  message: z.string(),
  relatedEntityId: z.string().nullable(),
  createdAt: z.string(),
  read: z.boolean(),
});

const InviteSchema = z.object({
  id: z.string(),
  orgId: z.string(),
  email: z.string(),
  role: z.string(),
  token: z.string(),
  status: z.string(),
  createdAt: z.string(),
});

const EmailSettingSchema = z.object({
  id: z.string(),
  orgId: z.string(),
  provider: z.string(),
  from: z.string(),
  hasApiKey: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const parseJson = <T>(value: string | null, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const stringifyJson = (value: unknown) => JSON.stringify(value);

const seedOrg = { id: "org_demo", name: "SpendOps Demo Org" };

const seedUsers = [
  { id: "usr_emp_01", email: "employee@demo.com", role: "employee" },
  { id: "usr_mgr_01", email: "manager@demo.com", role: "manager" },
  { id: "usr_fin_01", email: "finance@demo.com", role: "finance" },
];

const seedMemberships = [
  { id: "memb_emp_01", userId: "usr_emp_01", orgId: "org_demo", role: "employee" },
  { id: "memb_mgr_01", userId: "usr_mgr_01", orgId: "org_demo", role: "manager" },
  { id: "memb_fin_01", userId: "usr_fin_01", orgId: "org_demo", role: "finance" },
];

const seedTransactions = [
  {
    id: "txn_1029",
    orgId: "org_demo",
    merchant: "Blue Bottle Coffee",
    amount: 42.5,
    currency: "USD",
    occurredAt: new Date("2026-01-17T14:22:00Z"),
    memo: null,
    status: "requires_receipt",
    category: "Meals",
    hasReceipt: false,
    policyFlags: stringifyJson([]),
    approvalRequired: false,
  },
  {
    id: "txn_1028",
    orgId: "org_demo",
    merchant: "Uber",
    amount: 18.2,
    currency: "USD",
    occurredAt: new Date("2026-01-17T12:05:00Z"),
    memo: "Airport run",
    status: "cleared",
    category: "Transport",
    hasReceipt: true,
    policyFlags: stringifyJson([]),
    approvalRequired: false,
  },
  {
    id: "txn_1027",
    orgId: "org_demo",
    merchant: "The Garden Grill",
    amount: 128.0,
    currency: "USD",
    occurredAt: new Date("2026-01-16T19:31:00Z"),
    memo: null,
    status: "needs_approval",
    category: "Meals",
    hasReceipt: true,
    policyFlags: stringifyJson([]),
    approvalRequired: true,
  },
  {
    id: "txn_1026",
    orgId: "org_demo",
    merchant: "AWS",
    amount: 560.44,
    currency: "USD",
    occurredAt: new Date("2026-01-16T03:11:00Z"),
    memo: "January infra usage",
    status: "pending",
    category: "Cloud",
    hasReceipt: false,
    policyFlags: stringifyJson([]),
    approvalRequired: false,
  },
  {
    id: "txn_1025",
    orgId: "org_demo",
    merchant: "Hotel Zephyr",
    amount: 890.0,
    currency: "USD",
    occurredAt: new Date("2026-01-15T23:40:00Z"),
    memo: "Client onsite lodging",
    status: "approved",
    category: "Travel",
    hasReceipt: true,
    policyFlags: stringifyJson([]),
    approvalRequired: false,
  },
];

const seedReceipts = [
  {
    id: "rcp_2001",
    orgId: "org_demo",
    fileName: "hotel_zephyr.pdf",
    uploadedAt: new Date("2026-01-15T23:45:00Z"),
    matchedTransactionId: "txn_1025",
    extractedText: "Hotel Zephyr • 2 nights • Total $890.00",
    extractionStatus: "complete",
    matchStatus: "matched",
    matchScore: stringifyJson({
      total: 0.94,
      amountScore: 0.98,
      dateScore: 0.93,
      merchantScore: 0.9,
      reason: "Exact amount, same day, strong merchant match.",
    }),
  },
  {
    id: "rcp_2002",
    orgId: "org_demo",
    fileName: "garden_grill.jpg",
    uploadedAt: new Date("2026-01-16T20:00:00Z"),
    matchedTransactionId: "txn_1027",
    extractedText: "Garden Grill • Dinner • Total $128.00",
    extractionStatus: "complete",
    matchStatus: "matched",
    matchScore: stringifyJson({
      total: 0.9,
      amountScore: 0.94,
      dateScore: 0.88,
      merchantScore: 0.86,
      reason: "Amount aligned with receipt total and merchant name.",
    }),
  },
];

const seedPolicies = [
  {
    id: "pol_5001",
    orgId: "org_demo",
    name: "Meals max spend",
    type: "max_spend",
    params: stringifyJson({ limit: "75" }),
    active: true,
    createdAt: new Date("2026-01-10T09:00:00Z"),
  },
  {
    id: "pol_5003",
    orgId: "org_demo",
    name: "Memo required",
    type: "memo_required",
    params: stringifyJson({ value: "required" }),
    active: true,
    createdAt: new Date("2026-01-10T09:00:00Z"),
  },
  {
    id: "pol_5002",
    orgId: "org_demo",
    name: "No alcohol",
    type: "category_block",
    params: stringifyJson({ category: "Alcohol" }),
    active: true,
    createdAt: new Date("2026-01-10T09:00:00Z"),
  },
];

const seedApprovals = [
  {
    id: "apr_3001",
    orgId: "org_demo",
    transactionId: "txn_1027",
    state: "pending",
    reviewerId: "usr_mgr_01",
    requiredRole: "manager",
    createdAt: new Date("2026-01-16T20:30:00Z"),
    updatedAt: new Date("2026-01-16T20:30:00Z"),
    comments: stringifyJson([]),
  },
];

const seedNotifications = [
  {
    id: "not_6001",
    orgId: "org_demo",
    type: "warning",
    message: "Approval required for txn_1027",
    relatedEntityId: "apr_3001",
    createdAt: new Date("2026-01-16T20:30:00Z"),
    read: false,
  },
];

const seedAuditEvents = [
  {
    id: "evt_4001",
    orgId: "org_demo",
    actorId: "usr_mgr_01",
    action: "approval.requested",
    entityType: "approval",
    entityId: "apr_3001",
    timestamp: new Date("2026-01-16T20:30:00Z"),
    metadata: stringifyJson({ transactionId: "txn_1027" }),
  },
];

const toTransaction = (record: {
  id: string;
  merchant: string;
  amount: number;
  currency: string;
  occurredAt: Date;
  memo: string | null;
  status: string;
  category: string;
  hasReceipt: boolean;
  policyFlags: string;
  approvalRequired: boolean;
}) =>
  TransactionSchema.parse({
    ...record,
    occurredAt: record.occurredAt.toISOString(),
    policyFlags: parseJson<string[]>(record.policyFlags, []),
  });

const toReceipt = (record: {
  id: string;
  fileName: string;
  uploadedAt: Date;
  matchedTransactionId: string | null;
  extractedText: string;
  extractionStatus: string;
  matchStatus: string;
  matchScore: string | null;
}) =>
  ReceiptSchema.parse({
    ...record,
    uploadedAt: record.uploadedAt.toISOString(),
    matchScore: parseJson(record.matchScore, null),
  });

const toPolicy = (record: {
  id: string;
  name: string;
  type: string;
  params: string;
  active: boolean;
  createdAt: Date;
}) =>
  PolicySchema.parse({
    ...record,
    params: parseJson(record.params, {}),
    createdAt: record.createdAt.toISOString(),
  });

const toApproval = (record: {
  id: string;
  transactionId: string;
  state: string;
  reviewerId: string;
  requiredRole: string;
  createdAt: Date;
  updatedAt: Date;
  comments: string;
}) =>
  ApprovalSchema.parse({
    ...record,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    comments: parseJson(record.comments, []),
  });

const toNotification = (record: {
  id: string;
  type: string;
  message: string;
  relatedEntityId: string | null;
  createdAt: Date;
  read: boolean;
}) =>
  NotificationSchema.parse({
    ...record,
    createdAt: record.createdAt.toISOString(),
  });

const toAuditEvent = (record: {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: Date;
  metadata: string | null;
}) =>
  AuditEventSchema.parse({
    ...record,
    timestamp: record.timestamp.toISOString(),
    metadata: parseJson(record.metadata, undefined),
  });

const toInvite = (record: {
  id: string;
  orgId: string;
  email: string;
  role: string;
  token: string;
  status: string;
  createdAt: Date;
}) =>
  InviteSchema.parse({
    ...record,
    createdAt: record.createdAt.toISOString(),
  });

const randomToken = () =>
  `tok_${Math.random().toString(16).slice(2)}_${Date.now()}`;

const toEmailSetting = (record: {
  id: string;
  orgId: string;
  provider: string;
  from: string;
  apiKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}) =>
  EmailSettingSchema.parse({
    id: record.id,
    orgId: record.orgId,
    provider: record.provider,
    from: record.from,
    hasApiKey: Boolean(record.apiKey),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  });

const getEmailConfig = async (orgId: string) => {
  const setting = await prisma.emailSetting.findUnique({
    where: { orgId },
  });
  if (setting) {
    return {
      provider: setting.provider,
      from: setting.from,
      apiKey: setting.apiKey ?? "",
    };
  }
  return {
    provider: process.env.EMAIL_PROVIDER ?? "console",
    from: process.env.EMAIL_FROM ?? "SpendOps <invites@spendops.local>",
    apiKey: process.env.RESEND_API_KEY ?? "",
  };
};

const sendEmail = async (input: {
  provider: string;
  from: string;
  apiKey?: string;
  to: string;
  subject: string;
  html: string;
}) => {
  if (input.provider === "resend") {
    if (!input.apiKey) {
      // eslint-disable-next-line no-console
      console.warn("[Email] RESEND_API_KEY missing; falling back to console.");
      // eslint-disable-next-line no-console
      console.log(`[Email] Send to ${input.to}: ${input.subject}`);
      return;
    }

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: input.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
      }),
    });
    return;
  }

  // eslint-disable-next-line no-console
  console.log(`[Email] Send to ${input.to}: ${input.subject}`);
};

const seedIfEmpty = async () => {
  const orgCount = await prisma.org.count();
  if (orgCount === 0) {
    await prisma.org.create({ data: seedOrg });
  }

  const userCount = await prisma.user.count();
  if (userCount === 0) {
    await prisma.user.createMany({ data: seedUsers });
  }

  const membershipCount = await prisma.membership.count();
  if (membershipCount === 0) {
    await prisma.membership.createMany({ data: seedMemberships });
  }

  const transactionCount = await prisma.transaction.count();
  if (transactionCount === 0) {
    await prisma.transaction.createMany({ data: seedTransactions });
  }

  const receiptCount = await prisma.receipt.count();
  if (receiptCount === 0) {
    await prisma.receipt.createMany({ data: seedReceipts });
  }

  const policyCount = await prisma.policy.count();
  if (policyCount === 0) {
    await prisma.policy.createMany({ data: seedPolicies });
  }

  const approvalCount = await prisma.approval.count();
  if (approvalCount === 0) {
    await prisma.approval.createMany({ data: seedApprovals });
  }

  const notificationCount = await prisma.notification.count();
  if (notificationCount === 0) {
    await prisma.notification.createMany({ data: seedNotifications });
  }

  const auditCount = await prisma.auditEvent.count();
  if (auditCount === 0) {
    await prisma.auditEvent.createMany({ data: seedAuditEvents });
  }
};

const addAuditEvent = async (input: {
  actorId: string;
  orgId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, string>;
}) => {
  await prisma.auditEvent.create({
    data: {
      id: `evt_${Date.now()}`,
      orgId: input.orgId,
      actorId: input.actorId,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      timestamp: new Date(),
      metadata: input.metadata ? stringifyJson(input.metadata) : null,
    },
  });
};

const addNotification = async (input: {
  orgId: string;
  type: "info" | "warning";
  message: string;
  relatedEntityId?: string | null;
}) => {
  await prisma.notification.create({
    data: {
      id: `not_${Date.now()}`,
      orgId: input.orgId,
      type: input.type,
      message: input.message,
      relatedEntityId: input.relatedEntityId ?? null,
      createdAt: new Date(),
      read: false,
    },
  });
};

const applyComplianceToTransaction = (
  transaction: z.infer<typeof TransactionSchema>,
  policies: z.infer<typeof PolicySchema>[],
) => {
  const { policyFlags, approvalRequired, status } = deriveCompliance(
    transaction,
    policies,
  );
  return {
    ...transaction,
    policyFlags,
    approvalRequired,
    status,
  };
};

const ensureApprovalForTransaction = async (
  transaction: z.infer<typeof TransactionSchema> & { orgId: string },
) => {
  if (!transaction.approvalRequired) return;
  const existing = await prisma.approval.findFirst({
    where: { transactionId: transaction.id },
  });
  if (existing) return;

  const requiredRole = routeApprovalRole(transaction, transaction.policyFlags);
  const reviewerId = requiredRole === "finance" ? "usr_fin_01" : "usr_mgr_01";
  const newApproval = await prisma.approval.create({
    data: {
      id: `apr_${Date.now()}`,
      orgId: transaction.orgId,
      transactionId: transaction.id,
      state: "pending",
      reviewerId,
      requiredRole,
      createdAt: new Date(),
      updatedAt: new Date(),
      comments: stringifyJson([]),
    },
  });

  await addNotification({
    orgId: transaction.orgId,
    type: "warning",
    message: `Approval required for ${transaction.id}`,
    relatedEntityId: newApproval.id,
  });
};

const updateTransactionReceipt = async (transactionId: string) => {
  const transaction = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (!transaction) return;

  const policies = (await prisma.policy.findMany({
    where: { orgId: transaction.orgId },
  })).map(toPolicy);
  const updated = applyComplianceToTransaction(
    toTransaction(transaction),
    policies,
  );

  await prisma.transaction.update({
    where: { id: transactionId },
    data: {
      hasReceipt: true,
      status: updated.status,
      policyFlags: stringifyJson(updated.policyFlags),
      approvalRequired: updated.approvalRequired,
    },
  });
};

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/auth/login", async (req, res) => {
  const bodySchema = z.object({ email: z.string().email() });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  try {
    const { token, user } = await loginWithEmail(parsed.data.email);
    res.json({ data: { token, user } });
  } catch {
    res.status(401).json({ error: "Invalid credentials" });
  }
});

app.get("/me", requireAuth, (req, res) => {
  res.json({ data: (req as AuthenticatedRequest).user });
});

app.post("/auth/refresh", requireAuth, async (req, res) => {
  const header = req.header("authorization") ?? "";
  const match = header.match(/^Bearer (.+)$/i);
  if (!match) {
    res.status(401).json({ error: "Missing Authorization bearer token" });
    return;
  }

  const refreshed = await refreshSession(match[1]);
  if (!refreshed) {
    res.status(401).json({ error: "Session expired" });
    return;
  }

  res.json({ data: refreshed });
});

app.get("/orgs", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const memberships = await prisma.membership.findMany({
    where: { userId: auth.user?.id },
    include: { org: true },
  });
  res.json({
    data: memberships.map((membership) => ({
      id: membership.orgId,
      name: membership.org.name,
      role: membership.role,
    })),
  });
});

app.post("/auth/switch-org", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const bodySchema = z.object({ orgId: z.string() });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  try {
    const session = await createSessionForUser({
      userId: auth.user?.id ?? "",
      orgId: parsed.data.orgId,
    });
    res.json({ data: session });
  } catch {
    res.status(404).json({ error: "Org not found" });
  }
});

app.get(
  "/orgs/invites",
  requireAuth,
  requireRole(["manager", "finance"]),
  async (req, res) => {
    const auth = req as AuthenticatedRequest;
    const orgId = auth.user?.orgId ?? "org_demo";
    const invites = await prisma.invite.findMany({
      where: { orgId },
      orderBy: { createdAt: "desc" },
    });
    res.json({ data: invites.map(toInvite) });
  },
);

app.post(
  "/orgs/invite",
  requireAuth,
  requireRole(["manager", "finance"]),
  async (req, res) => {
    const auth = req as AuthenticatedRequest;
    const orgId = auth.user?.orgId ?? "org_demo";
    const bodySchema = z.object({
      email: z.string().email(),
      role: z.enum(["employee", "manager", "finance"]),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid payload" });
      return;
    }

    const existingInvite = await prisma.invite.findFirst({
      where: { orgId, email: parsed.data.email.toLowerCase(), status: "pending" },
    });
    if (existingInvite) {
      res.status(409).json({ error: "Invite already pending" });
      return;
    }

    const invite = await prisma.invite.create({
      data: {
        id: `inv_${Date.now()}`,
        orgId,
        email: parsed.data.email.toLowerCase(),
        role: parsed.data.role,
        token: randomToken(),
        status: "pending",
        createdAt: new Date(),
      },
    });

    // Delivery stub: log or emit via provider placeholder.
    const inviteUrl = `http://localhost:3000/login?invite=${invite.token}`;
    const config = await getEmailConfig(orgId);
    await sendEmail({
      provider: config.provider,
      from: config.from,
      apiKey: config.apiKey,
      to: invite.email,
      subject: "You're invited to SpendOps AI",
      html: `<p>You have been invited to SpendOps AI.</p><p><a href="${inviteUrl}">Accept invite</a></p>`,
    });

    res.status(201).json({ data: toInvite(invite) });
  },
);

app.post("/orgs/invites/accept", async (req, res) => {
  const bodySchema = z.object({ token: z.string() });
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const invite = await prisma.invite.findUnique({
    where: { token: parsed.data.token },
  });
  if (!invite || invite.status !== "pending") {
    res.status(404).json({ error: "Invite not found" });
    return;
  }

  const email = invite.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        id: `usr_${Date.now()}`,
        email,
        role: invite.role,
        createdAt: new Date(),
      },
    });
  }

  const existingMembership = await prisma.membership.findFirst({
    where: { userId: user.id, orgId: invite.orgId },
  });
  if (!existingMembership) {
    await prisma.membership.create({
      data: {
        id: `memb_${Date.now()}`,
        userId: user.id,
        orgId: invite.orgId,
        role: invite.role,
        createdAt: new Date(),
      },
    });
  }

  await prisma.invite.update({
    where: { id: invite.id },
    data: { status: "accepted" },
  });

  await addAuditEvent({
    orgId: invite.orgId,
    actorId: user.id,
    action: "org.invite.accepted",
    entityType: "invite",
    entityId: invite.id,
    metadata: { email: invite.email, role: invite.role },
  });

  const session = await createSessionForUser({
    userId: user.id,
    orgId: invite.orgId,
  });
  res.json({ data: session });
});

app.get(
  "/settings/email",
  requireAuth,
  requireRole(["manager", "finance"]),
  async (req, res) => {
    const auth = req as AuthenticatedRequest;
    const orgId = auth.user?.orgId ?? "org_demo";
    const setting = await prisma.emailSetting.findUnique({ where: { orgId } });
    if (!setting) {
      res.json({
        data: {
          orgId,
          provider: "console",
          from: "SpendOps <invites@spendops.local>",
          hasApiKey: false,
        },
      });
      return;
    }
    res.json({ data: toEmailSetting(setting) });
  },
);

app.put(
  "/settings/email",
  requireAuth,
  requireRole(["manager", "finance"]),
  async (req, res) => {
    const auth = req as AuthenticatedRequest;
    const orgId = auth.user?.orgId ?? "org_demo";
    const bodySchema = z.object({
      provider: z.string(),
      from: z.string(),
      apiKey: z.string().optional(),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid payload" });
      return;
    }

    const setting = await prisma.emailSetting.upsert({
      where: { orgId },
      update: {
        provider: parsed.data.provider,
        from: parsed.data.from,
        apiKey: parsed.data.apiKey ?? null,
      },
      create: {
        id: `eml_${Date.now()}`,
        orgId,
        provider: parsed.data.provider,
        from: parsed.data.from,
        apiKey: parsed.data.apiKey ?? null,
      },
    });

    res.json({ data: toEmailSetting(setting) });
  },
);

app.post(
  "/settings/email/test",
  requireAuth,
  requireRole(["manager", "finance"]),
  async (req, res) => {
    const auth = req as AuthenticatedRequest;
    const orgId = auth.user?.orgId ?? "org_demo";
    const bodySchema = z.object({ to: z.string().email() });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid payload" });
      return;
    }

    const config = await getEmailConfig(orgId);
    await sendEmail({
      provider: config.provider,
      from: config.from,
      apiKey: config.apiKey,
      to: parsed.data.to,
      subject: "SpendOps AI test email",
      html: "<p>This is a test email from SpendOps AI.</p>",
    });

    res.json({ data: { ok: true } });
  },
);

app.get("/transactions", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const querySchema = z.object({
    page: z.string().optional(),
    pageSize: z.string().optional(),
    missingReceipt: z.string().optional(),
  });

  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }

  const page = parsed.data.page ? Number(parsed.data.page) : 1;
  const pageSize = parsed.data.pageSize ? Number(parsed.data.pageSize) : 10;
  const missingReceipt = parsed.data.missingReceipt === "true";

  const policies = (await prisma.policy.findMany({
    where: { orgId },
  })).map(toPolicy);
  const baseWhere = { orgId };
  const where = missingReceipt ? { ...baseWhere, hasReceipt: false } : baseWhere;
  const [total, records] = await Promise.all([
    prisma.transaction.count({ where }),
    prisma.transaction.findMany({
      where,
      orderBy: { occurredAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const data = records.map((transaction) =>
    applyComplianceToTransaction(toTransaction(transaction), policies),
  );

  res.json({
    data,
    page,
    pageSize,
    total,
  });
});

app.get("/receipts", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const records = await prisma.receipt.findMany({
    where: { orgId },
    orderBy: { uploadedAt: "desc" },
  });
  res.json({ data: records.map(toReceipt) });
});

app.post("/receipts", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const bodySchema = z.object({
    fileName: z.string(),
    matchedTransactionId: z.string().nullable().optional(),
  });

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const matchScore = parsed.data.matchedTransactionId
    ? {
        total: 0.72,
        amountScore: 0.78,
        dateScore: 0.7,
        merchantScore: 0.68,
        reason: "Partial match based on amount and recent date.",
      }
    : null;

  const newReceipt = await prisma.receipt.create({
    data: {
      id: `rcp_${Date.now()}`,
      orgId,
      fileName: parsed.data.fileName,
      uploadedAt: new Date(),
      matchedTransactionId: parsed.data.matchedTransactionId ?? null,
      extractedText: "OCR pending — awaiting extraction",
      extractionStatus: "pending",
      matchStatus: parsed.data.matchedTransactionId ? "suggested" : "unmatched",
      matchScore: matchScore ? stringifyJson(matchScore) : null,
    },
  });

  if (newReceipt.matchedTransactionId) {
    await updateTransactionReceipt(newReceipt.matchedTransactionId);
    const updated = await prisma.transaction.findUnique({
      where: { id: newReceipt.matchedTransactionId },
    });
    if (updated) {
      const policies = (await prisma.policy.findMany({
        where: { orgId },
      })).map(toPolicy);
      await ensureApprovalForTransaction({
        ...applyComplianceToTransaction(toTransaction(updated), policies),
        orgId: updated.orgId,
      });
    }
  }

  res.status(201).json({ data: toReceipt(newReceipt) });
});

app.post("/receipts/match", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const bodySchema = z.object({
    transactionId: z.string(),
    fileName: z.string(),
  });

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const matchScore = {
    total: 0.86,
    amountScore: 0.92,
    dateScore: 0.85,
    merchantScore: 0.81,
    reason: "Receipt extracted and aligned with transaction.",
  };

  const newReceipt = await prisma.receipt.create({
    data: {
      id: `rcp_${Date.now()}`,
      orgId,
      fileName: parsed.data.fileName,
      uploadedAt: new Date(),
      matchedTransactionId: parsed.data.transactionId,
      extractedText: "Matched receipt • Total aligns with transaction amount",
      extractionStatus: "complete",
      matchStatus: "matched",
      matchScore: stringifyJson(matchScore),
    },
  });

  await updateTransactionReceipt(parsed.data.transactionId);
  const updated = await prisma.transaction.findUnique({
    where: { id: parsed.data.transactionId },
  });
  if (updated) {
    const policies = (await prisma.policy.findMany({
      where: { orgId },
    })).map(toPolicy);
    await ensureApprovalForTransaction({
      ...applyComplianceToTransaction(toTransaction(updated), policies),
      orgId: updated.orgId,
    });
  }

  res.status(201).json({ data: toReceipt(newReceipt) });
});

app.post("/receipts/:id/complete", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const receiptId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  let updated: z.infer<typeof ReceiptSchema> | null = null;
  const receipt = await prisma.receipt.findUnique({
    where: { id: receiptId },
  });
  if (!receipt) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  const existingScore = parseJson(receipt.matchScore, null) as
    | {
        total: number;
        amountScore: number;
        dateScore: number;
        merchantScore: number;
        reason: string;
      }
    | null;
  const nextMatchScore =
    existingScore ??
    {
      total: 0.8,
      amountScore: 0.85,
      dateScore: 0.78,
      merchantScore: 0.76,
      reason: "OCR completed and matching improved confidence.",
    };

  const nextMatchStatus = deriveMatchStatus({
    matchScoreTotal: nextMatchScore?.total ?? null,
    matchedTransactionId: receipt.matchedTransactionId,
  });

  const updatedRecord = await prisma.receipt.update({
    where: { id: receiptId },
    data: {
      extractionStatus: "complete",
      extractedText: receipt.extractedText.startsWith("OCR pending")
        ? "Extracted: Merchant and totals detected from receipt."
        : receipt.extractedText,
      matchScore: stringifyJson(nextMatchScore),
      matchStatus: nextMatchStatus,
    },
  });

  updated = toReceipt(updatedRecord);

  if (!updated) {
    res.status(404).json({ error: "Receipt not found" });
    return;
  }

  if (updated.matchedTransactionId && updated.matchStatus === "matched") {
    await updateTransactionReceipt(updated.matchedTransactionId);
    const updatedTransaction = await prisma.transaction.findUnique({
      where: { id: updated.matchedTransactionId },
    });
    if (updatedTransaction) {
      const policies = (await prisma.policy.findMany({
        where: { orgId },
      })).map(toPolicy);
      await ensureApprovalForTransaction({
        ...applyComplianceToTransaction(toTransaction(updatedTransaction), policies),
        orgId: updatedTransaction.orgId,
      });
    }
  }

  res.json({ data: updated });
});

app.get("/approvals", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const [records, policies] = await Promise.all([
    prisma.approval.findMany({
      where: { orgId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.policy.findMany({ where: { orgId } }),
  ]);
  const policyList = policies.map(toPolicy);

  const enriched = await Promise.all(
    records.map(async (approval) => {
      const transaction = await prisma.transaction.findUnique({
        where: { id: approval.transactionId },
      });
      if (!transaction) return toApproval(approval);
      const compliance = applyComplianceToTransaction(
        toTransaction(transaction),
        policyList,
      );
      const requiredRole = routeApprovalRole(
        compliance,
        compliance.policyFlags,
      );
      return {
        ...toApproval(approval),
        requiredRole,
      };
    }),
  );

  res.json({ data: enriched });
});

app.post(
  "/approvals/:id/resolve",
  requireAuth,
  requireRole(["manager", "finance"]),
  async (req, res) => {
    const auth = req as AuthenticatedRequest;
    const orgId = auth.user?.orgId ?? "org_demo";
    const approvalId = Array.isArray(req.params.id)
      ? req.params.id[0]
      : req.params.id;
  const bodySchema = z.object({
    state: z.enum(["approved", "denied", "needs_info"]),
    comment: z.string().optional(),
  });

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const actorRole = (req as AuthenticatedRequest).user?.role;

  const targetApproval = await prisma.approval.findUnique({
    where: { id: approvalId },
  });

  if (!targetApproval) {
    res.status(404).json({ error: "Approval not found" });
    return;
  }

  if (actorRole !== targetApproval.requiredRole) {
    res.status(403).json({ error: "Wrong role for this approval" });
    return;
  }

  const existingComments = parseJson<string[]>(
    targetApproval.comments,
    [],
  );
  const nextComments = parsed.data.comment
    ? [...existingComments, parsed.data.comment]
    : existingComments;

  await prisma.approval.update({
    where: { id: approvalId },
    data: {
      state: parsed.data.state,
      updatedAt: new Date(),
      comments: stringifyJson(nextComments),
    },
  });

  await addAuditEvent({
    orgId,
    actorId: targetApproval.reviewerId,
    action: `approval.${parsed.data.state}`,
    entityType: "approval",
    entityId: targetApproval.id,
    metadata: parsed.data.comment ? { comment: parsed.data.comment } : undefined,
    });
  await addNotification({
    orgId,
    type: parsed.data.state === "approved" ? "info" : "warning",
    message: `Approval ${parsed.data.state} for ${targetApproval.transactionId}`,
    relatedEntityId: targetApproval.id,
  });

  const updatedApprovals = await prisma.approval.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
  });
  res.json({ data: updatedApprovals.map(toApproval) });
  },
);

app.get("/approvals/:id/history", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const approvalId = Array.isArray(req.params.id)
    ? req.params.id[0]
    : req.params.id;
  const history = await prisma.auditEvent.findMany({
    where: { entityId: approvalId, orgId },
    orderBy: { timestamp: "desc" },
  });
  res.json({ data: history.map(toAuditEvent) });
});

app.get("/audit-events", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const querySchema = z.object({
    action: z.string().optional(),
    actorId: z.string().optional(),
    entityType: z.string().optional(),
    entityId: z.string().optional(),
    q: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    format: z.enum(["json", "csv"]).optional(),
  });

  const parsed = querySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }

  const where: Prisma.AuditEventWhereInput = { orgId };
  if (parsed.data.action) {
    where.action = { contains: parsed.data.action };
  }
  if (parsed.data.actorId) {
    where.actorId = { contains: parsed.data.actorId };
  }
  if (parsed.data.entityType) {
    where.entityType = { contains: parsed.data.entityType };
  }
  if (parsed.data.entityId) {
    where.entityId = { contains: parsed.data.entityId };
  }
  if (parsed.data.from || parsed.data.to) {
    where.timestamp = {};
    if (parsed.data.from) {
      where.timestamp.gte = new Date(parsed.data.from);
    }
    if (parsed.data.to) {
      where.timestamp.lte = new Date(parsed.data.to);
    }
  }
  if (parsed.data.q) {
    const q = parsed.data.q;
    where.OR = [
      { action: { contains: q } },
      { entityType: { contains: q } },
      { entityId: { contains: q } },
      { metadata: { contains: q } },
    ];
  }

  const records = await prisma.auditEvent.findMany({
    where,
    orderBy: { timestamp: "desc" },
    take: 200,
  });
  const events = records.map(toAuditEvent);

  if (parsed.data.format === "csv") {
    res.setHeader("Content-Type", "text/csv");
    res.send(toAuditCsv(events));
    return;
  }

  res.json({ data: events });
});

app.get("/policies", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const records = await prisma.policy.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
  });
  res.json({ data: records.map(toPolicy) });
});

app.post("/policies", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const bodySchema = z.object({
    name: z.string(),
    type: PolicySchema.shape.type,
    params: z.record(z.string(), z.string()),
    active: z.boolean().optional(),
  });

  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid payload" });
    return;
  }

  const newPolicy = await prisma.policy.create({
    data: {
      id: `pol_${Date.now()}`,
      orgId,
      name: parsed.data.name,
      type: parsed.data.type,
      params: stringifyJson(parsed.data.params),
      active: parsed.data.active ?? true,
      createdAt: new Date(),
    },
  });

  res.status(201).json({ data: toPolicy(newPolicy) });
});

app.get("/notifications", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const records = await prisma.notification.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
  });
  res.json({ data: records.map(toNotification) });
});

app.post("/notifications/:id/read", requireAuth, async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const notificationId = Array.isArray(req.params.id)
    ? req.params.id[0]
    : req.params.id;
  const existing = await prisma.notification.findUnique({
    where: { id: notificationId },
  });
  if (!existing) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }

  if (existing.orgId !== orgId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await prisma.notification.update({
    where: { id: notificationId },
    data: { read: true },
  });

  const records = await prisma.notification.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
  });
  res.json({ data: records.map(toNotification) });
});

app.post("/approvals/reminders/run", requireAuth, requireRole(["manager", "finance"]), async (req, res) => {
  const auth = req as AuthenticatedRequest;
  const orgId = auth.user?.orgId ?? "org_demo";
  const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 24 * 2);

  const overdue = await prisma.approval.findMany({
    where: {
      orgId,
      state: "pending",
      createdAt: { lt: cutoff },
    },
  });

  const reminders = await Promise.all(
    overdue.map(async (approval) => {
      await addNotification({
        orgId,
        type: "warning",
        message: `Reminder: approval ${approval.id} still pending`,
        relatedEntityId: approval.id,
      });
      return approval.id;
    }),
  );

  res.json({ data: { count: reminders.length, approvals: reminders } });
});

const port = process.env.PORT ? Number(process.env.PORT) : 4000;

const start = async () => {
  await seedIfEmpty();
  if (process.env.ENABLE_REMINDER_CRON === "true") {
    setInterval(async () => {
      const orgs = await prisma.org.findMany();
      for (const org of orgs) {
        const cutoff = new Date(Date.now() - 1000 * 60 * 60 * 24 * 2);
        const overdue = await prisma.approval.findMany({
          where: { orgId: org.id, state: "pending", createdAt: { lt: cutoff } },
        });
        for (const approval of overdue) {
          await addNotification({
            orgId: org.id,
            type: "warning",
            message: `Reminder: approval ${approval.id} still pending`,
            relatedEntityId: approval.id,
          });
        }
      }
    }, 1000 * 60 * 10);
  }
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`SpendOps API listening on http://localhost:${port}`);
  });
};

start().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to start API:", error);
});
