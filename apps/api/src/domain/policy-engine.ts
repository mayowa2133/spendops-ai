export type PolicyType = "max_spend" | "category_block" | "memo_required";

export type Policy = {
  type: PolicyType;
  params: Record<string, string>;
  active: boolean;
};

export type TransactionStatus =
  | "pending"
  | "cleared"
  | "requires_receipt"
  | "needs_approval"
  | "approved";

export type Transaction = {
  amount: number;
  category: string;
  memo: string | null;
  hasReceipt: boolean;
  status: TransactionStatus;
  policyFlags: string[];
  approvalRequired: boolean;
};

export const POLICY_FLAGS = {
  missingReceipt: "Missing receipt",
  overSpendLimit: "Over spend limit",
  blockedCategory: "Blocked category",
  missingMemo: "Missing memo",
};

export const evaluatePolicyFlags = (
  transaction: Transaction,
  policies: Policy[],
): string[] => {
  const flags: string[] = [];
  const activePolicies = policies.filter((policy) => policy.active);

  for (const policy of activePolicies) {
    if (policy.type === "max_spend") {
      const limit = Number(policy.params.limit ?? policy.params.value ?? "0");
      if (!Number.isNaN(limit) && transaction.amount > limit) {
        flags.push(POLICY_FLAGS.overSpendLimit);
      }
    }

    if (policy.type === "category_block") {
      const blocked = policy.params.category ?? policy.params.value ?? "";
      if (
        blocked &&
        transaction.category.toLowerCase() === blocked.toLowerCase()
      ) {
        flags.push(POLICY_FLAGS.blockedCategory);
      }
    }

    if (policy.type === "memo_required") {
      if (!transaction.memo || transaction.memo.trim().length === 0) {
        flags.push(POLICY_FLAGS.missingMemo);
      }
    }
  }

  return flags;
};

export const deriveCompliance = (
  transaction: Transaction,
  policies: Policy[],
): {
  policyFlags: string[];
  approvalRequired: boolean;
  status: TransactionStatus;
} => {
  const policyFlags = evaluatePolicyFlags(transaction, policies);
  if (!transaction.hasReceipt) {
    policyFlags.push(POLICY_FLAGS.missingReceipt);
  }

  const approvalRequired = policyFlags.some(
    (flag) => flag !== POLICY_FLAGS.missingReceipt,
  );

  const status = !transaction.hasReceipt
    ? "requires_receipt"
    : approvalRequired
      ? "needs_approval"
      : transaction.status === "pending"
        ? "pending"
        : "cleared";

  return {
    policyFlags,
    approvalRequired,
    status,
  };
};

export const routeApprovalRole = (
  transaction: Transaction,
  policyFlags: string[],
) => {
  if (
    transaction.amount >= 500 ||
    policyFlags.includes(POLICY_FLAGS.overSpendLimit) ||
    policyFlags.includes(POLICY_FLAGS.blockedCategory)
  ) {
    return "finance" as const;
  }

  return "manager" as const;
};
