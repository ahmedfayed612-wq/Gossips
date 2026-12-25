/** The real GO&SIPS lettering, traced from the printed cup sleeve. Takes the current text colour. */
export function Wordmark({ className = "h-6", title = "GO&SIPS" }: { className?: string; title?: string }) {
  return <span role="img" aria-label={title} className={`wordmark ${className}`} />;
}
