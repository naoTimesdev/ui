import assert from "node:assert/strict";
import { test } from "node:test";
import {
  leaveForDiscord,
  returnFromDiscord,
  safeRedirect,
} from "../app/utils/discord-login.ts";

test("only pages of this site are redirected to", () => {
  assert.equal(safeRedirect("/dashboard/new?a=b"), "/dashboard/new?a=b");
  assert.equal(safeRedirect(["/dashboard/profile"]), "/dashboard/profile");

  for (const bad of [
    "//evil.example",
    "/\\evil.example",
    "https://evil.example",
    "",
    null,
  ]) {
    assert.equal(safeRedirect(bad), "/dashboard");
  }
});

test("a login of Discord only counts once, soon, and in the browser that started it", (t) => {
  const saved = new Map<string, string>();
  const went: string[] = [];

  t.mock.timers.enable({ apis: ["Date"] });
  Object.assign(globalThis, {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    },
    window: { location: { assign: (url: string) => went.push(url) } },
  });

  assert.equal(returnFromDiscord(), undefined);

  leaveForDiscord("https://discord.test", "connect", "/dashboard/profile");
  assert.deepEqual(went, ["https://discord.test"]);
  assert.equal(returnFromDiscord()?.action, "connect");
  assert.equal(returnFromDiscord(), undefined);

  leaveForDiscord("https://discord.test", "login", "/dashboard");
  t.mock.timers.tick(10 * 60 * 1000);
  assert.equal(returnFromDiscord(), undefined);
});
