export interface ReleasePrediction {
  p25: string;
  p50: string;
  p80: string;
  source: string;
}

/** Short localized date/time range for a predicted release window */
export function formatEtaRange(prediction: ReleasePrediction, locale: string): string {
  const start = new Date(prediction.p25);
  const end = new Date(prediction.p80);
  const sameDay =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth() &&
    start.getDate() === end.getDate();

  const dateOpts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };
  const timeOpts: Intl.DateTimeFormatOptions = {
    hour: "2-digit",
    minute: "2-digit",
  };

  if (sameDay) {
    const day = start.toLocaleDateString(locale, dateOpts);
    const t1 = start.toLocaleTimeString(locale, timeOpts);
    const t2 = end.toLocaleTimeString(locale, timeOpts);

    return `${day}, ${t1}–${t2}`;
  }

  const d1 = start.toLocaleString(locale, { ...dateOpts, ...timeOpts });
  const d2 = end.toLocaleString(locale, { ...dateOpts, ...timeOpts });

  return `${d1} – ${d2}`;
}

/** Compact localized duration label in hours or days */
export function formatDurationHours(hours: number, locale: string): string {
  const nf = new Intl.NumberFormat(locale, {
    maximumFractionDigits: hours >= 10 ? 0 : 1,
  });

  if (hours >= 48) {
    const days = hours / 24;
    const df = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

    return `${df.format(days)}d`;
  }

  return `${nf.format(Math.max(0.1, hours))}h`;
}

/** Compact range label for an estimated role duration */
export function formatRoleEstimate(
  estimate: { p50Hours: number; p80Hours: number },
  locale: string,
): string {
  const low = formatDurationHours(estimate.p50Hours, locale);
  const high = formatDurationHours(estimate.p80Hours, locale);

  return low === high ? `~${low}` : `~${low}–${high}`;
}
