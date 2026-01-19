"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { acceptInvite, login } from "@/lib/mock-api";

const demoEmails = ["employee@demo.com", "manager@demo.com", "finance@demo.com"];

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(demoEmails[0]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inviteToken, setInviteToken] = useState("");

  useEffect(() => {
    const invite = searchParams.get("invite");
    if (invite) {
      setInviteToken(invite);
    }
  }, [searchParams]);

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Auth
        </p>
        <h1 className="text-3xl font-semibold text-zinc-900">Sign in</h1>
        <p className="mt-2 text-zinc-600">
          Use one of the demo accounts to simulate employee/manager/finance roles.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setError(null);
            setIsSubmitting(true);
            try {
              await login({ email });
              router.push("/transactions");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Login failed");
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <label className="block space-y-2 text-sm text-zinc-600">
            Email
            <select
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
            >
              {demoEmails.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            {isSubmitting ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-zinc-900">Accept invite</h2>
        <p className="mt-1 text-sm text-zinc-600">
          Paste an invite token to join an org.
        </p>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!inviteToken.trim()) return;
            setError(null);
            setIsSubmitting(true);
            try {
              await acceptInvite(inviteToken.trim());
              router.push("/transactions");
            } catch (e) {
              setError(e instanceof Error ? e.message : "Invite failed");
            } finally {
              setIsSubmitting(false);
            }
          }}
        >
          <input
            value={inviteToken}
            onChange={(event) => setInviteToken(event.target.value)}
            placeholder="invite token"
            className="w-full rounded-md border border-zinc-200 px-3 py-2 text-sm text-zinc-900"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-md border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 disabled:opacity-50"
          >
            {isSubmitting ? "Joining..." : "Join org"}
          </button>
        </form>
      </div>

      <p className="text-sm text-zinc-600">
        Back to{" "}
        <Link href="/" className="font-medium text-zinc-900">
          dashboard
        </Link>
        .
      </p>
    </div>
  );
}

