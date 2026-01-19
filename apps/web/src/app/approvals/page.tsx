"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  fetchApprovalHistory,
  fetchApprovals,
  fetchNotifications,
  markNotificationRead,
  resolveApproval,
} from "@/lib/mock-api";

const statusStyles: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  denied: "bg-rose-100 text-rose-800",
  needs_info: "bg-blue-100 text-blue-800",
};

export default function ApprovalsPage() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["approvals"],
    queryFn: fetchApprovals,
  });

  const {
    data: notifications,
    isLoading: isNotificationsLoading,
    refetch: refetchNotifications,
  } = useQuery({
    queryKey: ["notifications"],
    queryFn: fetchNotifications,
  });

  const [comments, setComments] = useState<Record<string, string>>({});
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<"all" | "manager" | "finance">(
    "all",
  );

  const { data: historyData, isLoading: isHistoryLoading } = useQuery({
    queryKey: ["approvals", activeHistoryId, "history"],
    queryFn: () =>
      activeHistoryId ? fetchApprovalHistory(activeHistoryId) : Promise.resolve([]),
    enabled: Boolean(activeHistoryId),
  });

  const mutation = useMutation({
    mutationFn: resolveApproval,
    onSuccess: () => {
      setComments({});
      refetch();
      refetchNotifications();
    },
  });

  const notificationMutation = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => {
      refetchNotifications();
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Approvals</h1>
        <p className="text-zinc-600">
          Manage approval queues and decision logs for flagged transactions.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-6 py-4 text-sm font-medium text-zinc-500">
          Notifications
        </div>
        {isNotificationsLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading notifications...
          </div>
        ) : notifications && notifications.length > 0 ? (
          <div className="divide-y divide-zinc-200">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className="flex flex-col gap-2 px-6 py-4 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {notification.message}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span className="rounded-full bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-700">
                    {notification.type}
                  </span>
                  <button
                    type="button"
                    disabled={notification.read || notificationMutation.isPending}
                    className="rounded-md border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 disabled:opacity-50"
                    onClick={() => notificationMutation.mutate(notification.id)}
                  >
                    {notification.read ? "Read" : "Mark read"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-8 text-sm text-zinc-500">
            No notifications yet.
          </div>
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-zinc-200 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm font-medium text-zinc-500">Approval queue</p>
          <select
            value={roleFilter}
            onChange={(event) =>
              setRoleFilter(event.target.value as "all" | "manager" | "finance")
            }
            className="rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
          >
            <option value="all">All roles</option>
            <option value="manager">Manager</option>
            <option value="finance">Finance</option>
          </select>
        </div>
        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading approvals...
          </div>
        ) : data && data.length > 0 ? (
          <div className="divide-y divide-zinc-200">
            {data
              .filter((approval) =>
                roleFilter === "all"
                  ? true
                  : approval.requiredRole === roleFilter,
              )
              .map((approval) => (
              <div
                key={approval.id}
                className="flex flex-col gap-4 px-6 py-4 text-sm"
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="font-medium text-zinc-900">
                      {approval.transactionId}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Reviewer: {approval.reviewerId} •{" "}
                      {new Date(approval.createdAt).toLocaleString()}
                    </p>
                    <p className="text-xs text-zinc-500">
                      Required role: {approval.requiredRole}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-2 md:flex-row md:items-center">
                    <span
                      className={`rounded-full px-2 py-1 text-[11px] font-medium ${statusStyles[approval.state] ?? "bg-zinc-100 text-zinc-800"}`}
                    >
                      {approval.state.replace("_", " ")}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className="rounded-md border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-700 disabled:opacity-50"
                        onClick={() =>
                          mutation.mutate({
                            id: approval.id,
                            state: "approved",
                            comment: comments[approval.id],
                          })
                        }
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className="rounded-md border border-rose-200 px-3 py-1 text-xs font-medium text-rose-700 disabled:opacity-50"
                        onClick={() =>
                          mutation.mutate({
                            id: approval.id,
                            state: "denied",
                            comment: comments[approval.id],
                          })
                        }
                      >
                        Deny
                      </button>
                      <button
                        type="button"
                        disabled={mutation.isPending}
                        className="rounded-md border border-blue-200 px-3 py-1 text-xs font-medium text-blue-700 disabled:opacity-50"
                        onClick={() =>
                          mutation.mutate({
                            id: approval.id,
                            state: "needs_info",
                            comment: comments[approval.id] || "Need more details.",
                          })
                        }
                      >
                        Request info
                      </button>
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                    Comments & history
                  </p>
                  <ul className="mt-2 space-y-1 text-xs text-zinc-600">
                    <li>Created: {new Date(approval.createdAt).toLocaleString()}</li>
                    <li>Updated: {new Date(approval.updatedAt).toLocaleString()}</li>
                    {approval.comments.length === 0 && (
                      <li className="text-zinc-400">No comments yet.</li>
                    )}
                    {approval.comments.map((comment, index) => (
                      <li key={`${approval.id}-${index}`}>• {comment}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="mt-3 text-xs font-medium text-blue-600"
                    onClick={() =>
                      setActiveHistoryId((prev) =>
                        prev === approval.id ? null : approval.id,
                      )
                    }
                  >
                    {activeHistoryId === approval.id
                      ? "Hide audit history"
                      : "View audit history"}
                  </button>
                  {activeHistoryId === approval.id && (
                    <div className="mt-3 rounded-md border border-zinc-200 bg-white p-3">
                      {isHistoryLoading ? (
                        <p className="text-xs text-zinc-500">Loading history...</p>
                      ) : historyData && historyData.length > 0 ? (
                        <ul className="space-y-1 text-xs text-zinc-600">
                          {historyData.map((event) => (
                            <li key={event.id}>
                              {new Date(event.timestamp).toLocaleString()} •{" "}
                              {event.action} • {event.actorId}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-zinc-500">
                          No audit events yet.
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex flex-col gap-2 md:flex-row md:items-center">
                  <input
                    value={comments[approval.id] ?? ""}
                    onChange={(event) =>
                      setComments((prev) => ({
                        ...prev,
                        [approval.id]: event.target.value,
                      }))
                    }
                    placeholder="Add a comment for this decision"
                    className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none"
                  />
                  <span className="text-xs text-zinc-500">
                    Comment will be attached to next action.
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-8 text-sm text-zinc-500">
            No approvals waiting.
          </div>
        )}
      </div>
    </div>
  );
}
