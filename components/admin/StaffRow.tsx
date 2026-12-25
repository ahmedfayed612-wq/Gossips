"use client";
import { useState, useTransition } from "react";
import { grantRole, revokeRole } from "@/lib/admin/actions";

const ROLES = ["owner", "manager", "cashier", "barista"] as const;

export function StaffRow({ userId, email, name, role, labels, self }: { userId: string; email: string; name: string; role: string | null; labels: { roles: Record<string, string>; grant: string; revoke: string }; self: boolean }) {
  const [value, setValue] = useState(role ?? "barista");
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <li className="flex flex-wrap items-center gap-3 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-lg font-semibold">{name || email}</p>
        <p className="text-ink-soft rtl:text-right" dir="ltr">
          {email}
        </p>
      </div>
      <select value={value} onChange={(e) => setValue(e.target.value)} disabled={self || pending} className="field !min-h-11 !w-36">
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
          className="btn btn-sm btn-olive"
        >
          {labels.grant}
        </button>
      )}
      {role && !self && (
        <button disabled={pending} onClick={() => start(async () => setMsg((await revokeRole(userId)).ok ? "✓" : "!"))} className="btn btn-sm text-rust hover:bg-paper-deep">
          {labels.revoke}
        </button>
      )}
      {msg && <span className="text-sm">{msg}</span>}
    </li>
  );
}
