import assert from "node:assert/strict";
import { test } from "node:test";
import { toStatus } from "../server/utils/status.ts";

test("other websites still get what the legacy UI gave them", () => {
  const encoder = { key: "ENC", name: "Encoder" };
  const custom = { key: "KFX", name: "Karaoke" };
  const project = {
    id: "01A",
    title: "Judul",
    startTime: null,
    updated: "2026-05-01T00:00:00Z",
    integrations: [{ id: "77", kind: "PVD_ANILIST" as const }],
    assignees: [
      { role: encoder, user: { username: "alice" } },
      { role: custom, user: null },
    ],
    progress: [
      {
        number: 3,
        scheduledAt: "2026-12-31T00:00:00Z",
        statuses: [
          { role: encoder, finished: true, substitute: null },
          { role: custom, finished: false, substitute: { username: "bob" } },
        ],
      },
    ],
  };
  const finished = { ...project, progress: [] };

  assert.deepEqual(toStatus([project, finished]), {
    "2026_0": {
      name: "Winter 2026",
      total_data: 1,
      data: [
        {
          id: "77",
          title: "Judul",
          episode: "3",
          airing_time: 1798675200,
          status: { Encode: true, Karaoke: false },
          staff: { Encode: "alice", Karaoke: "bob" },
        },
      ],
    },
  });
});
