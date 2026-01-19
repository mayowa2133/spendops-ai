"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  createInvite,
  fetchEmailSettings,
  fetchInvites,
  sendTestEmail,
  updateEmailSettings,
} from "@/lib/mock-api";

export default function OrgsPage() {
  const [provider, setProvider] = useState("console");
  const [from, setFrom] = useState("SpendOps <invites@spendops.local>");
  const [apiKey, setApiKey] = useState("");
  const [testEmail, setTestEmail] = useState("");
  const [isEmailInitialized, setIsEmailInitialized] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["org-invites"],
    queryFn: fetchInvites,
  });

  const {
    data: emailSettings,
    isLoading: isEmailLoading,
    refetch: refetchEmail,
  } = useQuery({
    queryKey: ["email-settings"],
    queryFn: fetchEmailSettings,
    onSuccess: (settings) => {
      if (isEmailInitialized) return;
      setProvider(settings.provider);
      setFrom(settings.from);
      setIsEmailInitialized(true);
    },
  });

  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"employee" | "manager" | "finance">(
    "employee",
  );

  const mutation = useMutation({
    mutationFn: createInvite,
    onSuccess: () => {
      setEmail("");
      refetch();
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateEmailSettings,
    onSuccess: () => {
      refetchEmail();
      setApiKey("");
      setSettingsError(null);
    },
  });

  const testMutation = useMutation({
    mutationFn: sendTestEmail,
  });


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-zinc-900">Org invites</h1>
        <p className="text-zinc-600">
          Invite teammates and manage access to this org.
        </p>
      </div>

      <form
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!email.trim()) return;
          mutation.mutate({ email, role });
        }}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-2 text-sm text-zinc-600">
            Invitee email
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="teammate@company.com"
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
            />
          </label>
          <label className="space-y-2 text-sm text-zinc-600">
            Role
            <select
              value={role}
              onChange={(event) =>
                setRole(event.target.value as "employee" | "manager" | "finance")
              }
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
            >
              <option value="employee">Employee</option>
              <option value="manager">Manager</option>
              <option value="finance">Finance</option>
            </select>
          </label>
        </div>
        <button
          type="submit"
          disabled={mutation.isPending}
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {mutation.isPending ? "Sending..." : "Send invite"}
        </button>
      </form>

      <div className="rounded-xl border border-zinc-200 bg-white">
        <div className="border-b border-zinc-200 px-6 py-4 text-sm font-medium text-zinc-500">
          Pending invites
        </div>
        {isLoading ? (
          <div className="px-6 py-8 text-sm text-zinc-500">
            Loading invites...
          </div>
        ) : data && data.length > 0 ? (
          <div className="divide-y divide-zinc-200">
            {data.map((invite) => (
              <div
                key={invite.id}
                className="flex flex-col gap-2 px-6 py-4 text-sm md:flex-row md:items-center md:justify-between"
              >
                <div>
                  <p className="font-medium text-zinc-900">{invite.email}</p>
                  <p className="text-xs text-zinc-500">
                    Role: {invite.role} • Status: {invite.status}
                  </p>
                </div>
                <div className="text-xs text-zinc-500">
                  Token: {invite.token}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-6 py-8 text-sm text-zinc-500">
            No invites yet.
          </div>
        )}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-zinc-900">Email settings</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Configure invite delivery for this org.
        </p>
        {isEmailLoading ? (
          <div className="mt-4 text-sm text-zinc-500">Loading settings...</div>
        ) : (
          <form
            className="mt-4 space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              setSettingsError(null);
              if (!from.trim()) {
                setSettingsError("From address is required.");
                return;
              }
              if (provider === "resend" && !apiKey && !emailSettings?.hasApiKey) {
                setSettingsError("API key is required for Resend.");
                return;
              }
              updateMutation.mutate({
                provider,
                from,
                apiKey: apiKey || undefined,
              });
            }}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <label className="space-y-2 text-sm text-zinc-600">
                Provider
                <select
                  value={provider}
                  onChange={(event) => setProvider(event.target.value)}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
                >
                  <option value="console">Console</option>
                  <option value="resend">Resend</option>
                </select>
              </label>
              <label className="space-y-2 text-sm text-zinc-600">
                From address
                <input
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
                />
              </label>
              <label className="space-y-2 text-sm text-zinc-600">
                API key (optional)
                <input
                  value={apiKey}
                  onChange={(event) => setApiKey(event.target.value)}
                  placeholder={
                    emailSettings?.hasApiKey
                      ? "Stored (••••••••)"
                      : "Add key"
                  }
                  className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
                />
              </label>
            </div>
            {settingsError && (
              <p className="text-sm text-rose-600">{settingsError}</p>
            )}
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {updateMutation.isPending ? "Saving..." : "Save settings"}
            </button>
            {emailSettings?.hasApiKey && (
              <p className="text-xs text-zinc-500">
                API key stored. Leave blank to keep existing key.
              </p>
            )}
          </form>
        )}
        <div className="mt-6 space-y-2">
          <p className="text-sm font-medium text-zinc-700">Send test email</p>
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <input
              value={testEmail}
              onChange={(event) => setTestEmail(event.target.value)}
              placeholder="test@company.com"
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
            />
            <button
              type="button"
              disabled={testMutation.isPending || !testEmail.trim()}
              className="rounded-md border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 disabled:opacity-50"
              onClick={() => testMutation.mutate({ to: testEmail })}
            >
              {testMutation.isPending ? "Sending..." : "Send test"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
