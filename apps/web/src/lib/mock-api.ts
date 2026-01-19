import {
  Approval,
  ApprovalSchema,
  AuditEvent,
  AuditEventSchema,
  Invite,
  InviteSchema,
  Notification,
  NotificationSchema,
  Policy,
  PolicySchema,
  Receipt,
  ReceiptSchema,
  Transaction,
  TransactionSchema,
} from "./schemas";
import { getToken, setSession } from "./auth";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type ApiResponse<T> = {
  data: T;
};

type PaginatedResponse<T> = ApiResponse<T> & {
  page: number;
  pageSize: number;
  total: number;
};

export async function fetchTransactions(input: {
  page: number;
  pageSize: number;
}): Promise<PaginatedResponse<Transaction[]>> {
  const token = getToken();
  const response = await fetch(
    `${API_URL}/transactions?page=${input.page}&pageSize=${input.pageSize}`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  if (!response.ok) {
    throw new Error("Failed to load transactions");
  }
  const payload: PaginatedResponse<Transaction[]> = await response.json();
  return {
    ...payload,
    data: TransactionSchema.array().parse(payload.data),
  };
}

export async function fetchReceipts(): Promise<Receipt[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/receipts`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load receipts");
  }
  const payload: ApiResponse<Receipt[]> = await response.json();
  return ReceiptSchema.array().parse(payload.data);
}

export async function uploadReceipt(input: {
  fileName: string;
  matchedTransactionId?: string | null;
}): Promise<Receipt> {
  const token = getToken();
  const response = await fetch(`${API_URL}/receipts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to upload receipt");
  }
  const payload: ApiResponse<Receipt> = await response.json();
  return ReceiptSchema.parse(payload.data);
}

export async function matchReceipt(input: {
  transactionId: string;
  fileName: string;
}): Promise<Receipt> {
  const token = getToken();
  const response = await fetch(`${API_URL}/receipts/match`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to match receipt");
  }
  const payload: ApiResponse<Receipt> = await response.json();
  return ReceiptSchema.parse(payload.data);
}

export async function completeReceiptExtraction(
  receiptId: string,
): Promise<Receipt> {
  const token = getToken();
  const response = await fetch(`${API_URL}/receipts/${receiptId}/complete`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to complete receipt extraction");
  }
  const payload: ApiResponse<Receipt> = await response.json();
  return ReceiptSchema.parse(payload.data);
}

export async function fetchMissingReceiptTransactions(): Promise<Transaction[]> {
  const token = getToken();
  const response = await fetch(
    `${API_URL}/transactions?missingReceipt=true&page=1&pageSize=50`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    },
  );
  if (!response.ok) {
    throw new Error("Failed to load missing receipts");
  }
  const payload: PaginatedResponse<Transaction[]> = await response.json();
  return TransactionSchema.array().parse(payload.data);
}

export async function fetchApprovals(): Promise<Approval[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/approvals`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load approvals");
  }
  const payload: ApiResponse<Approval[]> = await response.json();
  return ApprovalSchema.array().parse(payload.data);
}

export async function resolveApproval(input: {
  id: string;
  state: "approved" | "denied" | "needs_info";
  comment?: string;
}): Promise<Approval[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/approvals/${input.id}/resolve`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ state: input.state, comment: input.comment }),
  });
  if (!response.ok) {
    throw new Error("Failed to resolve approval");
  }
  const payload: ApiResponse<Approval[]> = await response.json();
  return ApprovalSchema.array().parse(payload.data);
}

export async function fetchApprovalHistory(
  approvalId: string,
): Promise<AuditEvent[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/approvals/${approvalId}/history`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load approval history");
  }
  const payload: ApiResponse<AuditEvent[]> = await response.json();
  return AuditEventSchema.array().parse(payload.data);
}

export async function fetchPolicies(): Promise<Policy[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/policies`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load policies");
  }
  const payload: ApiResponse<Policy[]> = await response.json();
  return PolicySchema.array().parse(payload.data);
}

export async function createPolicy(input: {
  name: string;
  type: "max_spend" | "category_block" | "memo_required";
  params: Record<string, string>;
  active?: boolean;
}): Promise<Policy> {
  const token = getToken();
  const response = await fetch(`${API_URL}/policies`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to create policy");
  }
  const payload: ApiResponse<Policy> = await response.json();
  return PolicySchema.parse(payload.data);
}

export async function fetchNotifications(): Promise<Notification[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/notifications`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load notifications");
  }
  const payload: ApiResponse<Notification[]> = await response.json();
  return NotificationSchema.array().parse(payload.data);
}

export async function markNotificationRead(
  notificationId: string,
): Promise<Notification[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/notifications/${notificationId}/read`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to mark notification read");
  }
  const payload: ApiResponse<Notification[]> = await response.json();
  return NotificationSchema.array().parse(payload.data);
}

export async function login(input: { email: string }): Promise<void> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Login failed");
  }
  const payload: ApiResponse<{ token: string; user: unknown }> =
    await response.json();
  setSession({
    token: payload.data.token,
    user: payload.data.user as never,
  });
}

export async function fetchOrgs(): Promise<
  { id: string; name: string; role: string }[]
> {
  const token = getToken();
  const response = await fetch(`${API_URL}/orgs`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load orgs");
  }
  const payload: ApiResponse<{ id: string; name: string; role: string }[]> =
    await response.json();
  return payload.data;
}

export async function switchOrg(orgId: string): Promise<void> {
  const token = getToken();
  const response = await fetch(`${API_URL}/auth/switch-org`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ orgId }),
  });
  if (!response.ok) {
    throw new Error("Failed to switch org");
  }
  const payload: ApiResponse<{ token: string; user: unknown }> =
    await response.json();
  setSession({
    token: payload.data.token,
    user: payload.data.user as never,
  });
}

export async function refreshSession(): Promise<void> {
  const token = getToken();
  const response = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (response.status === 401) {
    throw new Error("Session expired");
  }
  if (!response.ok) {
    throw new Error("Failed to refresh session");
  }
  const payload: ApiResponse<{ token: string; user: unknown }> =
    await response.json();
  setSession({
    token: payload.data.token,
    user: payload.data.user as never,
  });
}

export async function fetchInvites(): Promise<Invite[]> {
  const token = getToken();
  const response = await fetch(`${API_URL}/orgs/invites`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load invites");
  }
  const payload: ApiResponse<Invite[]> = await response.json();
  return InviteSchema.array().parse(payload.data);
}

export async function createInvite(input: {
  email: string;
  role: "employee" | "manager" | "finance";
}): Promise<Invite> {
  const token = getToken();
  const response = await fetch(`${API_URL}/orgs/invite`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to create invite");
  }
  const payload: ApiResponse<Invite> = await response.json();
  return InviteSchema.parse(payload.data);
}

export async function acceptInvite(token: string): Promise<void> {
  const response = await fetch(`${API_URL}/orgs/invites/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) {
    throw new Error("Failed to accept invite");
  }
  const payload: ApiResponse<{ token: string; user: unknown }> =
    await response.json();
  setSession({
    token: payload.data.token,
    user: payload.data.user as never,
  });
}

export async function fetchEmailSettings(): Promise<{
  orgId: string;
  provider: string;
  from: string;
  hasApiKey: boolean;
}> {
  const token = getToken();
  const response = await fetch(`${API_URL}/settings/email`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load email settings");
  }
  const payload: ApiResponse<{
    orgId: string;
    provider: string;
    from: string;
    hasApiKey: boolean;
  }> = await response.json();
  return payload.data;
}

export async function updateEmailSettings(input: {
  provider: string;
  from: string;
  apiKey?: string;
}): Promise<{
  orgId: string;
  provider: string;
  from: string;
  hasApiKey: boolean;
}> {
  const token = getToken();
  const response = await fetch(`${API_URL}/settings/email`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to update email settings");
  }
  const payload: ApiResponse<{
    orgId: string;
    provider: string;
    from: string;
    hasApiKey: boolean;
  }> = await response.json();
  return payload.data;
}

export async function sendTestEmail(input: { to: string }): Promise<void> {
  const token = getToken();
  const response = await fetch(`${API_URL}/settings/email/test`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });
  if (!response.ok) {
    throw new Error("Failed to send test email");
  }
}

export async function fetchAuditEvents(input?: {
  q?: string;
  action?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
}): Promise<
  {
    id: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    timestamp: string;
    metadata?: Record<string, string>;
  }[]
> {
  const token = getToken();
  const params = new URLSearchParams();
  if (input?.q) params.set("q", input.q);
  if (input?.action) params.set("action", input.action);
  if (input?.actorId) params.set("actorId", input.actorId);
  if (input?.entityType) params.set("entityType", input.entityType);
  if (input?.entityId) params.set("entityId", input.entityId);
  if (input?.from) params.set("from", input.from);
  if (input?.to) params.set("to", input.to);
  const response = await fetch(`${API_URL}/audit-events?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to load audit events");
  }
  const payload: ApiResponse<
    {
      id: string;
      actorId: string;
      action: string;
      entityType: string;
      entityId: string;
      timestamp: string;
      metadata?: Record<string, string>;
    }[]
  > = await response.json();
  return payload.data;
}

export async function exportAuditEventsCsv(input?: {
  q?: string;
  action?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
}): Promise<Blob> {
  const token = getToken();
  const params = new URLSearchParams();
  params.set("format", "csv");
  if (input?.q) params.set("q", input.q);
  if (input?.action) params.set("action", input.action);
  if (input?.actorId) params.set("actorId", input.actorId);
  if (input?.entityType) params.set("entityType", input.entityType);
  if (input?.entityId) params.set("entityId", input.entityId);
  if (input?.from) params.set("from", input.from);
  if (input?.to) params.set("to", input.to);

  const response = await fetch(`${API_URL}/audit-events?${params.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!response.ok) {
    throw new Error("Failed to export audit events");
  }
  return response.blob();
}
