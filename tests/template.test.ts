import assert from "node:assert/strict";
import { test } from "node:test";
import { fillTemplate } from "../app/utils/template.ts";

test("templates are filled in like the API does it", () => {
  const values = new Map([
    ["title", "Kanon $& {link}"],
    ["media_content", "a.png"],
  ]);
  const cases = {
    "**{title}**": "**Kanon $& {link}**",
    "{media_content}{media_content}": "a.pnga.png",
    "{unknown} {} { } {": "{unknown} {} { } {",
    "{{title}} }}": "{title} }",
    "{{{media_content}}}": "{a.png}",
  };

  for (const [template, expected] of Object.entries(cases)) {
    assert.equal(fillTemplate(template, values), expected);
  }
});
