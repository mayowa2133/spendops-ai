import { z } from "zod";

export const TransactionStatusSchema = z.enum([
  "pending",
  "cleared",
  "requires_receipt",
  "needs_approval",
  "approved",
]);

export const TransactionSchema = z.object({
  id: z.string(),
  merchant: z.string(),
  amount: z.number(),
  currency: z.string(),
  occurredAt: z.string(),
  memo: z.string().nullable(),
  status: TransactionStatusSchema,
  category: z.string(),
  hasReceipt: z.boolean(),
  policyFlags: z.array(z.string()),
  approvalRequired: z.boolean(),
});

export type Transaction = z.infer<typeof TransactionSchema>;

export const ReceiptSchema = z.object({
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

export type Receipt = z.infer<typeof ReceiptSchema>;

export const ApprovalSchema = z.object({
  id: z.string(),
  transactionId: z.string(),
  state: z.enum(["pending", "approved", "denied", "needs_info"]),
  reviewerId: z.string(),
  requiredRole: z.enum(["manager", "finance"]),
  createdAt: z.string(),
  updatedAt: z.string(),
  comments: z.array(z.string()),
});

export type Approval = z.infer<typeof ApprovalSchema>;

export const AuditEventSchema = z.object({
  id: z.string(),
  actorId: z.string(),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string(),
  timestamp: z.string(),
  metadata: z.record(z.string(), z.string()).optional(),
});

export type AuditEvent = z.infer<typeof AuditEventSchema>;

export const PolicySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(["max_spend", "category_block", "memo_required"]),
  params: z.record(z.string(), z.string()),
  active: z.boolean(),
  createdAt: z.string(),
});

export type Policy = z.infer<typeof PolicySchema>;

export const NotificationSchema = z.object({
  id: z.string(),
  type: z.enum(["info", "warning"]),
  message: z.string(),
  relatedEntityId: z.string().nullable(),
  createdAt: z.string(),
  read: z.boolean(),
});

export type Notification = z.infer<typeof NotificationSchema>;

export const InviteSchema = z.object({
  id: z.string(),
  orgId: z.string(),
  email: z.string(),
  role: z.string(),
  token: z.string(),
  status: z.string(),
  createdAt: z.string(),
});

export type Invite = z.infer<typeof InviteSchema>;
