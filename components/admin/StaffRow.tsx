"use client";
import { useState, useTransition } from "react";
import { grantRole, revokeRole } from "@/lib/admin/actions";

const ROLES = ["owner", "manager", "cashier", "barista"] as const;

export function StaffRow({ userId, email, name, role, labels, self }: { userId: string; email: string; name: string; role: string | null; labels: { roles: Record<string, string>; grant: string; revoke: string }; self: boolean }) {
  const [value, setValue] = useState(role ?? "barista");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{name || email}</p>
        <p className="text-sm text-ink-soft" dir="ltr">
          {email}
        </p>
      </div>
      <select value={value} onChange={(e) => setValue(e.target.value)} disabled={self || pending} className="h-11 rounded-lg border border-line bg-white/70 px-2">
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {labels.roles[r]}
          </option>
        ))}
      </select>
      {!self && (
        <button
          disabled={pending || value === role}
          onClick={() => start(async () => setMsg((await grantRole(userId, value)).ok ? "✓" : "!"))}
          className="min-h-11 rounded-full bg-ink px-4 text-sm text-paper disabled:opacity-40"
        >
          {labels.grant}
        </button>
      )}
      {role && !self && (
        <button disabled={pending} onClick={() => start(async () => setMsg((await revokeRole(userId)).ok ? "✓" : "!"))} className="min-h-11 px-2 text-sm underline underline-offset-4">
          {labels.revoke}
        </button>
      )}
      {msg && <span className="text-sm">{msg}</span>}
    </li>
  );
}
