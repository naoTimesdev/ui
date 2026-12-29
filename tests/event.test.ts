import assert from "node:assert/strict";
import { test } from "node:test";
import { eventChanges } from "../app/utils/event.ts";

const reason = (old_reason: string | null, new_reason: string | null) =>
  eventChanges({ type: "progress_delay_changed", number: 1, old_reason, new_reason });

test("only what changed in a list is shown", () => {
  const [bob, eve] = [
    { id: "bob", privilege: "admin", extras: [] },
    { id: "eve", privilege: "owner", extras: [] },
  ];

  assert.deepEqual(
    eventChanges({ id: "x", before: { owners: [eve] }, after: { owners: [eve, bob] } }),
    [{ field: "owners", before: [], after: [bob] }],
  );
  assert.deepEqual(
    eventChanges({
      type: "aliases_changed",
      batch: "x",
      old_aliases: ["a", "b"],
      new_aliases: ["b", "c"],
    }),
    [{ field: "aliases", before: ["a"], after: ["c"] }],
  );
});

test("another order is one change", () => {
  assert.deepEqual(
    eventChanges({
      type: "roles_reordered",
      old_order: ["TL", "TM"],
      new_order: ["TM", "TL"],
    }),
    [{ field: "order", before: ["TL, TM"], after: ["TM, TL"] }],
  );
});

test("a long text is compared line by line", () => {
  assert.deepEqual(
    eventChanges({ before: { body: "a\n\nb" }, after: { body: "a\n\nc\nd" } }),
    [{ field: "body", before: ["b"], after: ["c", "d"] }],
  );
  assert.deepEqual(eventChanges({ before: { body: "" }, after: { body: "a" } }), [
    { field: "body", before: [], after: ["a"] },
  ]);
});

test("something can be new, gone or replaced", () => {
  assert.deepEqual(reason(null, "late"), [
    { field: "reason", before: [], after: ["late"] },
  ]);
  assert.deepEqual(reason("late", null), [
    { field: "reason", before: ["late"], after: [] },
  ]);
  assert.deepEqual(eventChanges({ before: {}, after: { avatar: { key: "x" } } }), [
    { field: "avatar", before: [], after: [{ key: "x" }] },
  ]);
});

test("the rest is only told, without what the title says already", () => {
  assert.deepEqual(eventChanges({ id: "x", name: "A server" }), []);
  assert.deepEqual(eventChanges({ type: "role_added", key: "TS", name: "Typesetter" }), [
    { field: "name", after: ["Typesetter"] },
  ]);
  assert.deepEqual(
    eventChanges({ id: "x", premium: "y", added_seconds: null, ends_at: null }),
    [],
  );
});
