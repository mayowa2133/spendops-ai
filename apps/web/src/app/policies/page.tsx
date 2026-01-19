"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { createPolicy, fetchPolicies } from "@/lib/mock-api";

const policyTypes = [
  { value: "max_spend", label: "Max spend" },
  { value: "category_block", label: "Blocked category" },
  { value: "memo_required", label: "Memo required" },
] as const;

export default function PoliciesPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["policies"],
    queryFn: fetchPolicies,
  });

  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof policyTypes)[number]["value"]>(
    "max_spend",
  );
  const [paramValue, setParamValue] = useState("");

  const mutation = useMutation({
    mutationFn: createPolicy,
    onSuccess: () => {
      setName("");
      setParamValue("");
      refetch();
    },
  });

  const paramLabel =
    type === "max_spend"
      ? "Limit (USD)"
      : type === "category_block"
        ? "Category name"
        : "Memo prompt";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Policies</h1>
        <p className="text-zinc-600">
          Configure spend rules, thresholds, and compliance explanations.
        </p>
      </div>

      <form
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          mutation.mutate({
            name,
            type,
            params: { value: paramValue || "required" },
          });
        }}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-2 text-sm text-zinc-600">
            Policy name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Meals max spend"
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            />
          </label>
          <label className="space-y-2 text-sm text-zinc-600">
            Policy type
            <select
              value={type}
              onChange={(event) =>
                setType(event.target.value as (typeof policyTypes)[number]["value"])
              }
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            >
              {policyTypes.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm text-zinc-600">
            {paramLabel}
            <input
              value={paramValue}
              onChange={(event) => setParamValue(event.target.value)}
              placeholder={
                type === "max_spend"
                  ? "75"
                  : type === "category_block"
                    ? "Alcohol"
                    : "Add a memo explaining the spend"
              }
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {mutation.isPending ? "Saving..." : "Create policy"}
        </button>
      </form>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-6 py-4 text-sm font-medium text-zinc-500">
          Active policies
        </div>
        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading policies...
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {data?.map((policy) => (
              <div
                key={policy.id}
                className="flex flex-col gap-2 px-6 py-4 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-900">{policy.name}</p>
                  <p className="text-xs text-zinc-500">
                    {policy.type.replace("_", " ")} •{" "}
                    {Object.values(policy.params).join(", ")}
                  </p>
                </div>
                <div className="text-xs text-zinc-500">
                  {policy.active ? "Active" : "Inactive"} •{" "}
                  {new Date(policy.createdAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
