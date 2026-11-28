const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

function parseTweetDate(value: string): Date | null {
  const nativeMilliseconds = Date.parse(value);
  if (!Number.isNaN(nativeMilliseconds)) return new Date(nativeMilliseconds);

  // TwitterAPI.io's RFC-822-like value is valid in V8 but not consistently in
  // Hermes. Keep this fallback for fixtures and cached responses created
  // before the backend began returning ISO 8601.
  const match = /^(?:[A-Za-z]{3}\s+)?([A-Za-z]{3})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})\s+([+-])(\d{2})(\d{2})\s+(\d{4})$/.exec(value.trim());
  if (!match) return null;

  const [, monthName, day, hour, minute, second, sign, offsetHour, offsetMinute, year] = match;
  const month = MONTHS[monthName];
  if (month === undefined) return null;
  const offsetMinutes = (Number(offsetHour) * 60 + Number(offsetMinute)) * (sign === '+' ? 1 : -1);
  return new Date(Date.UTC(Number(year), month, Number(day), Number(hour), Number(minute), Number(second)) - offsetMinutes * 60_000);
}

// Mimics X's own timestamp format: seconds/minutes/hours as "3h", then
// falls back to a short date once it's more than a day old.
export function formatRelativeTime(isoDate: string): string {
  const date = parseTweetDate(isoDate);
  if (!date) return '';
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return `${Math.max(diffSec, 1)}s`;
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHr < 24) return `${diffHr}h`;
  if (diffDay < 7) return `${diffDay}d`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Formats large counts the way X does: 1.2K, 3.4M, etc.
export function formatCount(n: number): string {
  if (n < 1000) return `${n}`;
  if (n < 1_000_000) return `${(n / 1000).toFixed(n % 1000 >= 100 ? 1 : 0)}K`;
  return `${(n / 1_000_000).toFixed(1)}M`;
}
