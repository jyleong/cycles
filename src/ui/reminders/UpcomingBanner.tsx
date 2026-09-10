type UpcomingBannerProps = {
  lines: readonly string[];
};

export function UpcomingBanner({ lines }: UpcomingBannerProps) {
  if (lines.length === 0) return null;
  return (
    <aside className="upcoming-banner" role="status" aria-live="polite">
      <ul className="upcoming-banner__list">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </aside>
  );
}
