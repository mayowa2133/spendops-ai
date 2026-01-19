import { strict as assert } from "node:assert";
import test from "node:test";

import { deriveMatchStatus } from "../src/domain/receipt-lifecycle.ts";

test("deriveMatchStatus handles high confidence match", () => {
  const status = deriveMatchStatus({
    matchScoreTotal: 0.9,
    matchedTransactionId: "txn_1001",
  });
  assert.equal(status, "matched");
});

test("deriveMatchStatus handles suggested match", () => {
  const status = deriveMatchStatus({
    matchScoreTotal: 0.75,
    matchedTransactionId: "txn_1002",
  });
  assert.equal(status, "suggested");
});

test("deriveMatchStatus handles unmatched", () => {
  const status = deriveMatchStatus({
    matchScoreTotal: 0.5,
    matchedTransactionId: null,
  });
  assert.equal(status, "unmatched");
});
