/** One thing that an event is about, with what was there before if it replaced something */
export interface EventChange {
  field: string;
  /** `undefined` if nothing was replaced, then `after` only says more about the event */
  before?: unknown[];
  after: unknown[];
}

/** In the title of the event already, or only useful for programs */
const HIDDEN = new Set([
  "id",
  "type",
  "batch",
  "project",
  "server",
  "silent",
  "number",
  "role",
  "key",
  "finished",
  "released",
  "title",
  "username",
  "shared",
  "merged",
  "partners",
  "premium",
  "sync_id",
  "target",
  "is_deleted",
]);

const list = (value: unknown) =>
  Array.isArray(value)
    ? value
    : value === undefined || value === null || value === ""
      ? []
      : [value];

function without(items: unknown[], others: unknown[]) {
  const known = new Set(others.map((item) => JSON.stringify(item)));

  return items.filter((item) => !known.has(JSON.stringify(item)));
}

/** Only what is in one of them, so a long list shows the entry that was added */
function compare(field: string, before: unknown, after: unknown): EventChange {
  // Long texts line by line
  const items = (value: unknown) =>
    field === "body"
      ? String(value ?? "")
          .split("\n")
          .filter(Boolean)
      : list(value);
  const [old, now] = [items(before), items(after)];

  return { field, before: without(old, now), after: without(now, old) };
}

/** What the saved data of an event says, in a form that can be shown */
export function eventChanges(data: Record<string, unknown>): EventChange[] {
  const { before = {}, after = {}, ...rest } = data as Record<string, object>;
  const [old, now] = [before, after] as Record<string, unknown>[];
  const changes = [...new Set([...Object.keys(old!), ...Object.keys(now!)])].map((key) =>
    compare(key, old![key], now![key]),
  );

  for (const [key, value] of Object.entries(rest)) {
    if (key.startsWith("new_")) {
      const field = key.slice("new_".length);

      const previous = rest[`old_${field}`];

      // The same items, so comparing them one by one would not find anything
      changes.push(
        field === "order"
          ? {
              field,
              before: [list(previous).join(", ")],
              after: [list(value).join(", ")],
            }
          : compare(field, previous, value),
      );
    } else if (!key.startsWith("old_") && !HIDDEN.has(key)) {
      // The name of a server and the address of a feed are in the title already
      if ((key !== "name" && key !== "url") || rest.type) {
        changes.push({ field: key, after: list(value) });
      }
    }
  }

  return changes.filter(({ before: gone, after: come }) => gone?.length || come.length);
}
