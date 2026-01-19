"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  completeReceiptExtraction,
  fetchMissingReceiptTransactions,
  fetchReceipts,
  matchReceipt,
  uploadReceipt,
} from "@/lib/mock-api";

export default function ReceiptsPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["receipts"],
    queryFn: fetchReceipts,
    refetchInterval: 5000,
  });

  const {
    data: missingReceipts,
    isLoading: isMissingLoading,
    refetch: refetchMissing,
  } = useQuery({
    queryKey: ["missing-receipts"],
    queryFn: fetchMissingReceiptTransactions,
  });

  const [fileName, setFileName] = useState("");
  const [matchedTransactionId, setMatchedTransactionId] = useState("");
  const [matchInputs, setMatchInputs] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: uploadReceipt,
    onSuccess: () => {
      setFileName("");
      setMatchedTransactionId("");
      refetch();
      refetchMissing();
    },
  });

  const matchMutation = useMutation({
    mutationFn: matchReceipt,
    onSuccess: (_receipt, variables) => {
      setMatchInputs((prev) => ({ ...prev, [variables.transactionId]: "" }));
      refetch();
      refetchMissing();
    },
  });

  const extractMutation = useMutation({
    mutationFn: completeReceiptExtraction,
    onSuccess: () => {
      refetch();
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Receipts</h1>
        <p className="text-zinc-600">
          Upload receipts, match to transactions, and resolve missing items.
        </p>
      </div>

      <form
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!fileName.trim()) return;
          mutation.mutate({
            fileName,
            matchedTransactionId: matchedTransactionId || null,
          });
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm text-zinc-600">
            Receipt file name
            <input
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
              placeholder="e.g. lunch_receipt.jpg"
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            />
          </label>
          <label className="space-y-2 text-sm text-zinc-600">
            Matched transaction ID (optional)
            <input
              value={matchedTransactionId}
              onChange={(event) => setMatchedTransactionId(event.target.value)}
              placeholder="txn_1029"
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {mutation.isPending ? "Uploading..." : "Upload receipt"}
        </button>
      </form>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-6 py-4 text-sm font-medium text-zinc-500">
          Missing receipt queue
        </div>
        {isMissingLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading missing receipts...
          </div>
        ) : missingReceipts && missingReceipts.length > 0 ? (
          <div className="divide-y divide-zinc-200">
            {missingReceipts.map((transaction) => (
              <div
                key={transaction.id}
                className="flex flex-col gap-3 px-6 py-4 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {transaction.merchant}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {transaction.category} •{" "}
                    {new Date(transaction.occurredAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex w-full items-center gap-2 md:w-auto">
                  <input
                    value={matchInputs[transaction.id] ?? ""}
                    onChange={(event) =>
                      setMatchInputs((prev) => ({
                        ...prev,
                        [transaction.id]: event.target.value,
                      }))
                    }
                    placeholder="receipt_file.jpg"
                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none md:w-64"
                  />
                  <button
                    type="button"
                    className="rounded-md bg-zinc-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                    disabled={
                      matchMutation.isPending ||
                      !(matchInputs[transaction.id] ?? "").trim()
                    }
                    onClick={() =>
                      matchMutation.mutate({
                        transactionId: transaction.id,
                        fileName: matchInputs[transaction.id],
                      })
                    }
                  >
                    Match
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-8 text-sm text-zinc-500">
            All receipts are matched.
          </div>
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-6 py-4 text-sm font-medium text-zinc-500">
          Recent receipts
        </div>
        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading receipts...
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {data?.map((receipt) => (
              <div
                key={receipt.id}
                className="flex flex-col gap-2 px-6 py-4 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {receipt.fileName}
                  </p>
                  <p className="text-xs text-zinc-500">
                    Uploaded {new Date(receipt.uploadedAt).toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {receipt.extractedText}
                  </p>
                </div>
                <div className="text-right text-xs text-zinc-500">
                  <p>
                    {receipt.matchedTransactionId
                      ? `Matched to ${receipt.matchedTransactionId}`
                      : "Unmatched"}
                  </p>
                  <p>
                    Extraction: {receipt.extractionStatus}
                  </p>
                  <p>
                    Confidence:{" "}
                    {receipt.matchScore
                      ? `${Math.round(receipt.matchScore.total * 100)}%`
                      : "Pending"}
                  </p>
                  <p>Match status: {receipt.matchStatus.replace("_", " ")}</p>
                  {receipt.matchScore && (
                    <p className="mt-1 text-xs text-zinc-400">
                      Amount {Math.round(receipt.matchScore.amountScore * 100)}%
                      • Date {Math.round(receipt.matchScore.dateScore * 100)}%
                      • Merchant{" "}
                      {Math.round(receipt.matchScore.merchantScore * 100)}%
                    </p>
                  )}
                  {receipt.matchScore?.reason && (
                    <p className="mt-1 text-xs text-zinc-400">
                      {receipt.matchScore.reason}
                    </p>
                  )}
                  {receipt.extractionStatus === "pending" && (
                    <button
                      type="button"
                      className="mt-2 rounded-md border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600"
                      disabled={extractMutation.isPending}
                      onClick={() => extractMutation.mutate(receipt.id)}
                    >
                      Simulate OCR completion
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
