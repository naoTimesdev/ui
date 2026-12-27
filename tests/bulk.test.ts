import assert from "node:assert/strict";
import { test } from "node:test";
import { difference, withDraft } from "../app/utils/bulk.ts";

const status = (key: string, finished: boolean) => ({
  role: { key, name: key },
  finished,
});
const episode = {
  number: 3,
  title: null,
  finished: false,
  scheduledAt: null,
  delayReason: "Sakit",
  releaseUrl: null,
  statuses: [status("TL", true), status("ENC", false)],
};

test("only what is different is sent, and it can be undone", () => {
  const after = withDraft(episode, {
    // The same as before, so this is not a change
    statuses: { TL: true, ENC: true },
    finished: true,
    delayReason: "",
  });

  assert.deepEqual(difference(episode, after), {
    count: 3,
    change: {
      number: 3,
      statuses: [{ role: "ENC", finished: true }],
      finished: true,
      unsetDelay: true,
    },
  });
  assert.deepEqual(difference(after, episode).change, {
    number: 3,
    statuses: [{ role: "ENC", finished: false }],
    finished: false,
    delayReason: "Sakit",
  });
  assert.equal(difference(episode, withDraft(episode)).count, 0);
});

test("the link comes back when undoing takes back a cancelled release", () => {
  const released = { ...episode, finished: true, releaseUrl: "https://example.com" };
  const cancelled = { ...released, finished: false, releaseUrl: null };

  assert.deepEqual(difference(cancelled, released).change, {
    number: 3,
    finished: true,
    releaseUrl: "https://example.com",
  });
});
