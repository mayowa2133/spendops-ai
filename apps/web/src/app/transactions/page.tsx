"use client";

import { useQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useMemo, useRef, useState } from "react";

import { fetchTransactions } from "@/lib/mock-api";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const statusOptions = [
  "all",
  "pending",
  "cleared",
  "requires_receipt",
  "needs_approval",
  "approved",
] as const;

const sortOptions = [
  { value: "date_desc", label: "Newest first" },
  { value: "date_asc", label: "Oldest first" },
  { value: "amount_desc", label: "Amount high to low" },
  { value: "amount_asc", label: "Amount low to high" },
] as const;

const policyFlagDetails: Record<string, string> = {
  "Missing receipt": "Receipt required within 7 days of spend.",
  "Over spend limit": "Spend exceeds the configured policy threshold.",
  "Blocked category": "Category is disallowed by policy.",
  "Missing memo": "Memo required by policy.",
};

export default function TransactionsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]>(
    "all",
  );
  const [missingReceiptsOnly, setMissingReceiptsOnly] = useState(false);
  const [sortBy, setSortBy] = useState<(typeof sortOptions)[number]["value"]>(
    "date_desc",
  );
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["transactions", page, pageSize],
    queryFn: () => fetchTransactions({ page, pageSize }),
    keepPreviousData: true,
  });

  const filtered = useMemo(() => {
    if (!data?.data) return [];
    const result = data.data.filter((transaction) => {
      const matchesSearch =
        search.trim() === "" ||
        transaction.merchant.toLowerCase().includes(search.toLowerCase()) ||
        transaction.category.toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || transaction.status === statusFilter;
      const matchesReceipt = !missingReceiptsOnly || !transaction.hasReceipt;
      return matchesSearch && matchesStatus && matchesReceipt;
    });

    return result.sort((a, b) => {
      if (sortBy === "amount_desc") return b.amount - a.amount;
      if (sortBy === "amount_asc") return a.amount - b.amount;
      if (sortBy === "date_asc")
        return new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime();
      return new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime();
    });
  }, [data, missingReceiptsOnly, search, sortBy, statusFilter]);

  const parentRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72,
    overscan: 8,
  });
  const totalPages = data ? Math.ceil(data.total / data.pageSize) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">
          Transaction feed
        </h1>
        <p className="mt-2 text-zinc-600">
          Real-time spend with receipt and policy status.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col gap-4 border-b border-zinc-200 px-6 py-4">
          <div className="flex flex-col gap-3 text-sm text-zinc-600 md:flex-row md:items-center md:justify-between">
            <div className="text-sm font-medium text-zinc-500">
              Latest transactions
            </div>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search merchant or category"
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            />
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value as (typeof statusOptions)[number],
                )
              }
              className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status === "all" ? "All statuses" : status.replace("_", " ")}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(event) =>
                setSortBy(
                  event.target.value as (typeof sortOptions)[number]["value"],
                )
              }
              className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-zinc-600">
              <input
                type="checkbox"
                checked={missingReceiptsOnly}
                onChange={(event) => setMissingReceiptsOnly(event.target.checked)}
              />
              Missing receipts
            </label>
          </div>
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="rounded-md border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() =>
                  setPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={page >= totalPages}
                className="rounded-md border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading transactions...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            No transactions match these filters.
          </div>
        ) : (
          <div ref={parentRef} className="max-h-[480px] overflow-auto">
            <div
              style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
              className="relative divide-y divide-zinc-200"
            >
              {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                const transaction = filtered[virtualRow.index];
                return (
                  <div
                    key={transaction.id}
                    className="absolute left-0 right-0 flex items-center justify-between px-6 py-4"
                    style={{
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-zinc-900">
                        {transaction.merchant}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {transaction.category} •{" "}
                        {new Date(transaction.occurredAt).toLocaleString()}
                      </p>
                      {transaction.policyFlags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {transaction.policyFlags.map((flag) => (
                            <span
                              key={flag}
                              className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                              title={policyFlagDetails[flag] ?? "Policy flag"}
                            >
                              {flag}
                            </span>
                          ))}
                        </div>
                      )}
                      {transaction.policyFlags.length > 0 && (
                        <div className="text-xs text-amber-700">
                          {transaction.policyFlags
                            .map((flag) => policyFlagDetails[flag])
                            .filter(Boolean)
                            .join(" ")}
                        </div>
                      )}
                      {transaction.policyFlags.length > 0 && (
                        <button
                          type="button"
                          className="text-xs font-medium text-blue-600"
                          onClick={() =>
                            setExpandedId((prev) =>
                              prev === transaction.id ? null : transaction.id,
                            )
                          }
                        >
                          {expandedId === transaction.id
                            ? "Hide policy details"
                            : "View policy details"}
                        </button>
                      )}
                      {expandedId === transaction.id && (
                        <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                          <p className="font-semibold">Policy drill-down</p>
                          <ul className="mt-2 space-y-1">
                            {transaction.policyFlags.map((flag) => (
                              <li key={`${transaction.id}-${flag}`}>
                                {flag}: {policyFlagDetails[flag] ?? "Review policy."}
                              </li>
                            ))}
                          </ul>
                          <p className="mt-2 text-amber-700">
                            Suggested action: attach receipt or add memo to resolve.
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-zinc-900">
                        {currencyFormatter.format(transaction.amount)}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {transaction.status.replace("_", " ")}
                      </p>
                      {transaction.approvalRequired && (
                        <p className="text-xs font-medium text-amber-700">
                          Approval required
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
