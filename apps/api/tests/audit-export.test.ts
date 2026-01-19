import { strict as assert } from "node:assert";
import test from "node:test";

import { toAuditCsv } from "../src/domain/audit-export.ts";

test("toAuditCsv outputs header and rows", () => {
  const csv = toAuditCsv([
    {
      id: "evt_1",
      actorId: "usr_1",
      action: "org.invite.accepted",
      entityType: "invite",
      entityId: "inv_1",
      timestamp: "2026-01-19T10:00:00Z",
      metadata: { email: "test@demo.com" },
    },
  ]);

  const lines = csv.split("\n");
  assert.equal(lines.length, 2);
  assert.ok(lines[0].includes("actorId"));
  assert.ok(lines[1].includes("org.invite.accepted"));
});
