"use client";
import { useActionState } from "react";

type Result = { ok: true } | { ok: false; error: string };

/** Small wrapper so server pages can render forms bound to server actions with feedback. */
export function SimpleForm({ action, children, savedLabel, className = "" }: { action: (s: Result | null, f: FormData) => Promise<Result>; children: React.ReactNode; savedLabel: string; className?: string }) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
      <span role="status" className={state && !state.ok ? "text-rust" : ""}>
        {state?.ok ? savedLabel : state ? state.error : ""}
      </span>
    </form>
  );
}

export function ActionButton({ action, label, className = "" }: { action: () => Promise<unknown>; label: string; className?: string }) {
  return (
    <form action={async () => void (await action())}>
      <button className={className}>{label}</button>
    </form>
  );
}
