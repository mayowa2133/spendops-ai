"use client";

import { useMutation, useQuery } from "@tanstack/react-query";

import { fetchOrgs, switchOrg } from "@/lib/mock-api";

export default function OrgSwitcher() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["orgs"],
    queryFn: fetchOrgs,
  });

  const mutation = useMutation({
    mutationFn: switchOrg,
    onSuccess: () => {
      refetch();
      window.location.reload();
    },
  });

  if (isLoading) {
    return <span className="text-xs text-zinc-400">Loading orgs...</span>;
  }

  return (
    <select
      className="rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-700"
      onChange={(event) => mutation.mutate(event.target.value)}
      defaultValue=""
    >
      <option value="" disabled>
        Switch org
      </option>
      {data?.map((org) => (
        <option key={org.id} value={org.id}>
          {org.name} ({org.role})
        </option>
      ))}
    </select>
  );
}
