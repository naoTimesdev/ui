/** What Discord makes of a text. Everything else in it stays a string. */
export interface MarkdownNode {
  tag:
    | "bold"
    | "italic"
    | "underline"
    | "strike"
    | "spoiler"
    | "code"
    | "block"
    | "link"
    | "mention"
    | "time"
    | "emoji"
    | "heading"
    | "small"
    | "quote"
    | "item";
  children: (MarkdownNode | string)[];
  /** Of a link, or the picture of an emoji that belongs to a Discord server */
  href?: string;
  /** Which one of the letters of Discord a time has */
  format?: string;
  /** Of a heading from 1 to 3, or how deep an item of a list is */
  level?: number;
}
type Rule = [RegExp, (match: RegExpExecArray) => MarkdownNode | string];

const ADDRESS = String.raw`https?:\/\/(?:[^\s()<>]|\([^\s()<>]*\))+`;
const link = (href: string, children: MarkdownNode["children"]) =>
  ({ tag: "link", href, children }) as const;
const inside = (tag: MarkdownNode["tag"]) => (match: RegExpExecArray) => ({
  tag,
  children: parseInline(match[1]!),
});

const INLINE: Rule[] = [
  [/\\([^\sa-zA-Z0-9])/y, (match) => match[1]!],
  [
    /```(?:[\w+.-]+\n)?\n*([\s\S]+?)\n*```\n?/y,
    (match) => ({ tag: "block", children: [match[1]!] }),
  ],
  [
    /(`+)([\s\S]*?[^`])\1(?!`)/y,
    (match) => ({ tag: "code", children: [match[2]!.trim()] }),
  ],
  [
    new RegExp(String.raw`\[([^[\]\n]+)\]\(<?(${ADDRESS})>?(?: +"[^"\n]*")?\)`, "y"),
    (match) => link(match[2]!, parseInline(match[1]!)),
  ],
  [/<(https?:\/\/[^\s<>]+)>/y, (match) => link(match[1]!, [match[1]!])],
  // What ends a sentence is not a part of the address
  [/https?:\/\/[^\s<]+[^\s<.,:;"')\]*_~|]/y, (match) => link(match[0], [match[0]])],
  [
    /<t:(-?\d{1,12})(?::([tTdDfFR]))?>/y,
    (match) => ({ tag: "time", format: match[2] ?? "f", children: [match[1]!] }),
  ],
  [
    /<(a?)(:\w+:)(\d+)>/y,
    (match) => ({
      tag: "emoji",
      href: `https://cdn.discordapp.com/emojis/${match[3]}.${match[1] ? "gif" : "webp"}`,
      children: [match[2]!],
    }),
  ],
  // Not every name is one, whoever shows it has to look it up
  [/:[\w+-]+:/y, (match) => ({ tag: "emoji", children: [match[0]] })],
  [
    /<(@|#)[!&]?(\d+)>/y,
    (match) => ({ tag: "mention", children: [match[1]! + match[2]!] }),
  ],
  [/@(?:everyone|here)/y, (match) => ({ tag: "mention", children: [match[0]] })],
  [/\*\*([\s\S]+?)\*\*(?!\*)/y, inside("bold")],
  [/__([\s\S]+?)__(?!_)/y, inside("underline")],
  [/~~([\s\S]+?)~~/y, inside("strike")],
  [/\|\|([\s\S]+?)\|\|/y, inside("spoiler")],
  [/\*(?!\s)((?:\*\*|\\[\s\S]|[^\\*])+?)\*(?!\*)/y, inside("italic")],
  [/(?<!\w)_((?:__|\\[\s\S]|[^\\_])+?)_(?!\w)/y, inside("italic")],
];
/** These have to start a line */
const BLOCKS: Rule[] = [
  [
    /(#{1,3}) +([^\n]+)(?:\n|$)/y,
    (match) => ({
      tag: "heading",
      level: match[1]!.length,
      children: parseInline(match[2]!),
    }),
  ],
  [
    /-# +([^\n]+)(?:\n|$)/y,
    (match) => ({ tag: "small", children: parseInline(match[1]!) }),
  ],
  [/>>> ([\s\S]+)/y, (match) => ({ tag: "quote", children: parse(match[1]!, BLOCKS) })],
  [
    /(?:> [^\n]*(?:\n|$))+/y,
    (match) => ({
      tag: "quote",
      children: parse(match[0].replaceAll(/^> /gm, "").replace(/\n$/, ""), BLOCKS),
    }),
  ],
  [
    /( *)([-*]|\d{1,9}\.) +([^\n]+)(?:\n|$)/y,
    (match) => ({
      tag: "item",
      level: Math.min(Math.floor(match[1]!.length / 2), 10),
      children: [`${/\d/.test(match[2]!) ? match[2] : "•"} `, ...parseInline(match[3]!)],
    }),
  ],
];

function parse(text: string, blocks: Rule[]): MarkdownNode["children"] {
  const nodes: MarkdownNode["children"] = [];
  let position = 0;

  while (position < text.length) {
    const isNewLine = position === 0 || text[position - 1] === "\n";
    let node: MarkdownNode | string | undefined;

    for (const [pattern, make] of isNewLine ? [...blocks, ...INLINE] : INLINE) {
      pattern.lastIndex = position;

      const match = pattern.exec(text);

      if (match) {
        // The rules inside use the same patterns
        position = pattern.lastIndex;
        node = make(match);
        break;
      }
    }

    node ??= text[position++]!;

    if (typeof node === "string" && typeof nodes.at(-1) === "string") {
      nodes[nodes.length - 1] += node;
    } else {
      nodes.push(node);
    }
  }

  return nodes;
}

const parseInline = (text: string) => parse(text, []);

export const parseMarkdown = (text: string) => parse(text, BLOCKS);
