"use client";

import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { clearSession, getToken } from "@/lib/auth";
import { refreshSession } from "@/lib/mock-api";

export default function AuthGate() {
  const router = useRouter();
  const pathname = usePathname();
  const [expired, setExpired] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const token = getToken();
    if (!token) return;
    if (pathname === "/login") return;

    const refresh = async () => {
      try {
        setIsRefreshing(true);
        await refreshSession();
        setExpired(false);
      } catch {
        if (!isMounted) return;
        clearSession();
        setExpired(true);
      } finally {
        if (isMounted) {
          setIsRefreshing(false);
        }
      }
    };

    refresh();
    const interval = window.setInterval(refresh, 1000 * 60 * 10);

    return () => {
      isMounted = false;
      window.clearInterval(interval);
    };
  }, [pathname, router]);

  if (!expired) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[320px] rounded-xl border border-amber-200 bg-white p-4 shadow-lg">
      <p className="text-sm font-semibold text-zinc-900">Session expired</p>
      <p className="mt-1 text-xs text-zinc-600">
        Your session expired. Reconnect to keep working.
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={isRefreshing}
          className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
          onClick={async () => {
            try {
              setIsRefreshing(true);
              await refreshSession();
              setExpired(false);
            } catch {
              router.push("/login");
            } finally {
              setIsRefreshing(false);
            }
          }}
        >
          {isRefreshing ? "Reconnecting..." : "Reconnect"}
        </button>
        <button
          type="button"
          className="rounded-md border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700"
          onClick={() => router.push("/login")}
        >
          Go to login
        </button>
      </div>
    </div>
  );
}
