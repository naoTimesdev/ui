const KEY = "naotimesui.discord";
const MAX_AGE = 10 * 60 * 1000;

interface DiscordTrip {
  action: "login" | "connect";
  redirect: string;
  started: number;
}

/** Only pages of this site, a link must not lead somewhere else after logging in */
export function safeRedirect(value: unknown): string {
  const path = Array.isArray(value) ? value[0] : value;

  return typeof path === "string" && /^\/(?![/\\])/.test(path) ? path : "/dashboard";
}

/** Go to Discord, and remember why: it returns to the same page for everything */
export function leaveForDiscord(
  url: string,
  action: DiscordTrip["action"],
  redirect: string,
) {
  const trip: DiscordTrip = { action, redirect, started: Date.now() };

  localStorage.setItem(KEY, JSON.stringify(trip));
  window.location.assign(url);
}

/**
 * Why this browser went to Discord. Without an answer someone else started it: their link could
 * log this person in to an account that is not theirs.
 */
export function returnFromDiscord(): DiscordTrip | undefined {
  const saved = localStorage.getItem(KEY);

  localStorage.removeItem(KEY);

  const trip = saved ? (JSON.parse(saved) as DiscordTrip) : undefined;

  return trip && Date.now() - trip.started < MAX_AGE ? trip : undefined;
}
