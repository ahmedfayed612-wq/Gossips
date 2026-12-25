export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 lg:mb-8">
      <h1 className="title me-auto text-3xl lg:text-4xl">{title}</h1>
      {children}
    </div>
  );
}
