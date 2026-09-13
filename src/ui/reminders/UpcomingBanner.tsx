type UpcomingBannerProps = {
  lines: readonly string[];
};

export function UpcomingBanner({ lines }: UpcomingBannerProps) {
  if (lines.length === 0) return null;
  return (
    <aside
      className="mb-4 max-w-xl rounded-2xl border border-border bg-accent-soft px-4 py-3 text-ink"
      role="status"
      aria-live="polite"
    >
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </aside>
  );
}
