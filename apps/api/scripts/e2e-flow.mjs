const API_URL = process.env.API_URL ?? "http://localhost:4000";

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(message);
  }
};

const request = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, options);
  const bodyText = await response.text();
  let data = null;
  try {
    data = bodyText ? JSON.parse(bodyText) : null;
  } catch {
    data = null;
  }
  return { ok: response.ok, status: response.status, data };
};

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

const main = async () => {
  console.log("[e2e] starting flow against", API_URL);

  const login = await request("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "manager@demo.com" }),
  });
  assert(login.ok, "login failed");
  const token = login.data?.data?.token;
  assert(token, "missing token");

  const me = await request("/me", {
    headers: authHeader(token),
  });
  assert(me.ok, "me failed");

  const orgs = await request("/orgs", {
    headers: authHeader(token),
  });
  assert(orgs.ok && orgs.data?.data?.length > 0, "orgs missing");

  const invite = await request("/orgs/invite", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(token) },
    body: JSON.stringify({ email: "newhire@demo.com", role: "employee" }),
  });
  assert(invite.ok, "invite failed");
  const inviteToken = invite.data?.data?.token;
  assert(inviteToken, "missing invite token");

  const accept = await request("/orgs/invites/accept", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token: inviteToken }),
  });
  assert(accept.ok, "accept invite failed");
  const newToken = accept.data?.data?.token;
  assert(newToken, "missing new session token");

  const transactions = await request("/transactions?page=1&pageSize=5", {
    headers: authHeader(token),
  });
  assert(transactions.ok, "transactions failed");
  assert(Array.isArray(transactions.data?.data), "transactions not array");

  const receipts = await request("/receipts", {
    headers: authHeader(token),
  });
  assert(receipts.ok, "receipts failed");

  const newReceipt = await request("/receipts", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(token) },
    body: JSON.stringify({ fileName: "demo_receipt.jpg" }),
  });
  assert(newReceipt.ok, "create receipt failed");

  const approvals = await request("/approvals", {
    headers: authHeader(token),
  });
  assert(approvals.ok, "approvals failed");

  const audit = await request("/audit-events", {
    headers: authHeader(token),
  });
  assert(audit.ok, "audit events failed");

  const emailSettings = await request("/settings/email", {
    headers: authHeader(token),
  });
  assert(emailSettings.ok, "email settings failed");

  const testEmail = await request("/settings/email/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeader(token) },
    body: JSON.stringify({ to: "test@demo.com" }),
  });
  assert(testEmail.ok, "test email failed");

  const exportAudit = await request("/audit-events?format=csv", {
    headers: authHeader(token),
  });
  assert(exportAudit.ok, "audit CSV export failed");

  console.log("[e2e] success");
};

main().catch((error) => {
  console.error("[e2e] failed", error);
  process.exit(1);
});
