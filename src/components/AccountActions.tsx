"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

// Reconnect: runs the Meta login again (same Login Configuration), which refreshes the stored
// tokens and permissions for this account. Remove: deletes the account and all its data from the app.
export function AccountActions({ accountId, username, canReconnect = true, canRemove = true }: { accountId: string; username: string; canReconnect?: boolean; canRemove?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();

  
  async function remove() {
    // Removing deletes the account's automations, messages and history for good, so the username
    // must be typed (a single OK click is too easy to hit by mistake).
    const typed = prompt(
      `Remove @${username} from the app?\n\nThis permanently deletes its automations, messages, automation logs, ` +
        `scheduled posts and history in this app. Nothing changes on Instagram. This cannot be undone.\n\n` +
        `To reconnect it instead, press Cancel and use Reconnect.\n\nType ${username} to remove it:`,
    );
    if (typed == null) return;
    if (typed.trim().replace(/^@/, "").toLowerCase() !== username.toLowerCase()) {
      setErr("The username didn't match, so nothing was removed.");
      return;
    }
    setBusy(true);
    setErr(null);
    const res = await fetch(`/api/accounts/${accountId}`, { method: "DELETE" });
    if (!res.ok) {
      setBusy(false);
      setErr((await res.json().catch(() => ({}))).error ?? "Remove failed");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <>
      {/* Plain link: the route redirects to Facebook, so it must be a full page navigation. */}
      {canReconnect && <a className="btn secondary" href={`/api/auth/instagram?account=${accountId}`} title={`Log in to Meta again as @${username} to refresh its access and permissions`}>
        Reconnect
      </a>}
      {canRemove && (
        <button className="danger" onClick={remove} disabled={busy}>
          {busy ? "Removing…" : "Remove account"}
        </button>
      )}
      {err && <span className="error" style={{ margin: 0 }}>{err}</span>}
    </>
  );
}
