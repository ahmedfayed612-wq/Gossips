"use client";
export function PrintButton({ label }: { label: string }) {
  return (
    <button onClick={() => window.print()} className="min-h-12 rounded-full bg-ink px-6 text-paper">
      {label}
    </button>
  );
}
