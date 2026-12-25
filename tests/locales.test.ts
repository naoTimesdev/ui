import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const folder = new URL("../i18n/locales/", import.meta.url);

/** `{"common.save": ["{name}"]}`, every text with the values that it needs */
function texts(file: string) {
  const found: Record<string, string[]> = {};

  function walk(value: unknown, path: string) {
    if (typeof value === "string") {
      assert.ok(value.trim(), `${file}: ${path} is empty`);
      found[path] = (value.match(/\{\w+\}/g) ?? []).toSorted();
    } else {
      for (const [key, child] of Object.entries(value as object)) {
        walk(child, path ? `${path}.${key}` : key);
      }
    }
  }

  walk(JSON.parse(readFileSync(new URL(file, folder), "utf8")), "");

  return found;
}

test("every language has all the texts", () => {
  const expected = texts("id.json");

  for (const file of readdirSync(folder)) {
    assert.deepEqual(texts(file), expected, file);
  }
});
