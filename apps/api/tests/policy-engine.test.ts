import { strict as assert } from "node:assert";
import test from "node:test";

import {
  POLICY_FLAGS,
  deriveCompliance,
  evaluatePolicyFlags,
  routeApprovalRole,
} from "../src/domain/policy-engine.ts";

test("evaluatePolicyFlags applies active policies", () => {
  const transaction = {
    amount: 120,
    category: "Meals",
    memo: "",
    hasReceipt: true,
    status: "cleared",
    policyFlags: [],
    approvalRequired: false,
  };
  const policies = [
    { type: "max_spend", params: { limit: "75" }, active: true },
    { type: "memo_required", params: { value: "required" }, active: true },
  ];

  const flags = evaluatePolicyFlags(transaction, policies);
  assert.deepEqual(flags, [POLICY_FLAGS.overSpendLimit, POLICY_FLAGS.missingMemo]);
});

test("deriveCompliance includes missing receipt and status", () => {
  const transaction = {
    amount: 42,
    category: "Travel",
    memo: "Client visit",
    hasReceipt: false,
    status: "cleared",
    policyFlags: [],
    approvalRequired: false,
  };
  const { policyFlags, approvalRequired, status } = deriveCompliance(transaction, []);

  assert.ok(policyFlags.includes(POLICY_FLAGS.missingReceipt));
  assert.equal(approvalRequired, false);
  assert.equal(status, "requires_receipt");
});

test("routeApprovalRole escalates to finance for high risk", () => {
  const transaction = {
    amount: 800,
    category: "Cloud",
    memo: "January usage",
    hasReceipt: true,
    status: "cleared",
    policyFlags: [],
    approvalRequired: false,
  };

  const role = routeApprovalRole(transaction, [POLICY_FLAGS.overSpendLimit]);
  assert.equal(role, "finance");
});
