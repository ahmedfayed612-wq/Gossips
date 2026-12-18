export function DemoBanner({ text }: { text: string }) {
  if (process.env.DEMO_MODE === "false") return null;
  return <p className="micro bg-sand px-4 py-1.5 text-center normal-case tracking-normal">{text}</p>;
}
