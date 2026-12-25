import assert from "node:assert/strict";
import { test } from "node:test";
import { type MarkdownNode, parseMarkdown } from "../app/utils/discord-markdown.ts";

/** Short enough to compare: `bold(text)` */
function show(nodes: MarkdownNode["children"]): string {
  return nodes
    .map((node) => {
      if (typeof node === "string") {
        return node;
      }

      const { tag, level, href, format, children } = node;

      return `${tag}${level ?? ""}${format ?? ""}${href ? `<${href}>` : ""}(${show(children)})`;
    })
    .join("");
}

test("texts look like they do on Discord", () => {
  const cases = {
    "**a *b* c** d": "bold(a italic(b) c) d",
    "***a***": "bold(italic(a))",
    "__a__ _b_ ~~c~~ ||d||": "underline(a) italic(b) strike(c) spoiler(d)",
    "snake_case_name * 2 * 3": "snake_case_name * 2 * 3",
    "\\*a\\* **b": "*a* **b",
    "`**a**` ```ts\n# x\n```": "code(**a**) block(# x)",
    "[a **b**](https://a.b/c_(d)) x": "link<https://a.b/c_(d)>(a bold(b)) x",
    "[a](javascript:alert(1))": "[a](javascript:alert(1))",
    "https://a.b/x_y_z, <https://c.d>":
      "link<https://a.b/x_y_z>(https://a.b/x_y_z), link<https://c.d>(https://c.d)",
    "# A\nb # c\n-# d": "heading1(A)b # c\nsmall(d)",
    "> a\n> **b**\nc": "quote(a\nbold(b))c",
    ">>> a\n- b": "quote(a\nitem0(• b))",
    "- a\n  - b\n2. c": "item0(• a)item1(• b)item0(2. c)",
    "<@&12> <#3> @everyone <t:60:R> <t:60>":
      "mention(@12) mention(#3) mention(@everyone) timeR(60) timef(60)",
    ":newspaper::mega: | **:tada:**":
      "emoji(:newspaper:)emoji(:mega:) | bold(emoji(:tada:))",
    "<:hi:45><a:yo:67>":
      "emoji<https://cdn.discordapp.com/emojis/45.webp>(:hi:)emoji<https://cdn.discordapp.com/emojis/67.gif>(:yo:)",
    "`:tada:` https://a.b/:tada:/c a: b":
      "code(:tada:) link<https://a.b/:tada:/c>(https://a.b/:tada:/c) a: b",
    "<b>&amp;</b>": "<b>&amp;</b>",
  };

  for (const [text, expected] of Object.entries(cases)) {
    assert.equal(show(parseMarkdown(text)), expected);
  }
});

test("a text that never closes anything is still fast", () => {
  const start = performance.now();

  for (const part of ["*a", "[a](", "`", "_a ", "||", "> ", "**", "https://(", ":a"]) {
    parseMarkdown(part.repeat(4096 / part.length));
  }

  assert.ok(performance.now() - start < 1000);
});
