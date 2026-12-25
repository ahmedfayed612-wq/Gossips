export function DemoBanner({ text }: { text: string }) {
  if (process.env.DEMO_MODE === "false") return null;
  return <p className="bg-olive-deep px-4 py-1.5 text-center text-xs text-thread">{text}</p>;
}
