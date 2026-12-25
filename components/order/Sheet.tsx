"use client";
import { useEffect, useRef } from "react";

/** Bottom sheet on phones, centred dialog on larger screens. The footer never scrolls away. */
export function Sheet({ label, closeLabel, onClose, children, footer }: { label: string; closeLabel: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !dialog) return;
      // Keep the keyboard inside the dialog.
      const all = dialog.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, textarea, select");
      const first = all[0];
      const last = all[all.length - 1];
      if (!first) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <button aria-label={closeLabel} tabIndex={-1} className="absolute inset-0 cursor-default bg-olive-deep/75" onClick={onClose} />
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={label} className="sheet-up relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-paper text-ink outline-none sm:max-h-[86dvh] sm:rounded-3xl">
        <button onClick={onClose} aria-label={closeLabel} className="absolute end-3 top-3 z-10 grid size-11 place-items-center rounded-xl bg-paper/90 hover:bg-paper-deep">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" aria-hidden>
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="shrink-0 border-t border-line bg-paper px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}

/** − 1 + */
export function Stepper({ value, label, onChange, format }: { value: number; label: string; onChange: (n: number) => void; format: (n: number) => string }) {
  const b = "grid size-11 place-items-center rounded-lg text-xl font-medium hover:bg-paper-deep";
  return (
    <div className="flex shrink-0 items-center rounded-xl border-[1.5px] border-line" role="group" aria-label={label}>
      <button type="button" className={b} aria-label="−" onClick={() => onChange(value - 1)}>
        −
      </button>
      <span className="num w-6 text-center font-semibold" aria-live="polite">
        {format(value)}
      </span>
      <button type="button" className={b} aria-label="+" onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  );
}
