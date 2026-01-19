"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { exportAuditEventsCsv, fetchAuditEvents } from "@/lib/mock-api";

export default function AuditPage() {
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actorId, setActorId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["audit-events", search, action, entityType, actorId],
    queryFn: () =>
      fetchAuditEvents({
        q: search || undefined,
        action: action || undefined,
        entityType: entityType || undefined,
        actorId: actorId || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Audit events</h1>
        <p className="text-zinc-600">
          View a log of sensitive actions across the org.
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 md:grid-cols-6">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search (action/entity)"
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
        />
        <input
          value={action}
          onChange={(event) => setAction(event.target.value)}
          placeholder="Filter action"
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
        />
        <input
          value={entityType}
          onChange={(event) => setEntityType(event.target.value)}
          placeholder="Filter entity type"
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
        />
        <input
          value={actorId}
          onChange={(event) => setActorId(event.target.value)}
          placeholder="Filter actor"
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
        />
        <input
          type="date"
          value={fromDate}
          onChange={(event) => setFromDate(event.target.value)}
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
        />
        <input
          type="date"
          value={toDate}
          onChange={(event) => setToDate(event.target.value)}
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
        />
        <button
          type="button"
          className="rounded-md border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-700 md:col-span-6"
          onClick={async () => {
            const blob = await exportAuditEventsCsv({
              q: search || undefined,
              action: action || undefined,
              entityType: entityType || undefined,
              actorId: actorId || undefined,
              from: fromDate || undefined,
              to: toDate || undefined,
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "audit-events.csv";
            link.click();
            window.URL.revokeObjectURL(url);
          }}
        >
          Export CSV
        </button>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-6 py-4 text-sm font-medium text-zinc-500">
          Latest events
        </div>
        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">Loading events...</div>
        ) : data && data.length > 0 ? (
          <div className="divide-y divide-zinc-200">
            {data.map((event) => (
              <div
                key={event.id}
                className="flex flex-col gap-2 px-6 py-4 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {event.action} • {event.entityType}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {event.actorId} • {event.entityId}
                  </p>
                  {event.metadata && (
                    <p className="mt-1 text-xs text-zinc-500">
                      {Object.entries(event.metadata)
                        .map(([key, value]) => `${key}: ${value}`)
                        .join(" • ")}
                    </p>
                  )}
                </div>
                <div className="text-xs text-zinc-500">
                  {new Date(event.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-8 text-sm text-zinc-500">
            No audit events yet.
          </div>
        )}
      </div>
    </div>
  );
}
