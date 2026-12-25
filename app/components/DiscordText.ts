import type { VNode } from "vue";

const FORMATS: Record<string, Intl.DateTimeFormatOptions> = {
  t: { timeStyle: "short" },
  T: { timeStyle: "medium" },
  d: { dateStyle: "short" },
  D: { dateStyle: "long" },
  f: { dateStyle: "long", timeStyle: "short" },
  F: { dateStyle: "full", timeStyle: "short" },
};
/** The emoji by the names that Discord has for them, only loaded once a text is shown */
const emoji = shallowRef<Map<string, string>>();

/** A text of a message, with the Markdown of Discord */
export default defineComponent({
  props: { text: { type: String, required: true } },
  setup(props) {
    const { locale } = useI18n();

    const now = useMinute();

    // Without them the names stay, that is good enough
    onMounted(async () => {
      emoji.value ??= await import("~/assets/emoji.json").then(
        (names) => new Map(Object.entries(names.default)),
        () => undefined,
      );
    });

    function date(seconds: number, format: string) {
      const parsed = new Date(seconds * 1000);

      if (Number.isNaN(parsed.getTime())) {
        return "?";
      }

      return format === "R"
        ? timeAgo(parsed, locale.value, now.value)
        : parsed.toLocaleString(locale.value, FORMATS[format]);
    }

    function render(node: MarkdownNode | string): VNode | string {
      if (typeof node === "string") {
        return node;
      }

      const { tag, level = 0, href, format = "f" } = node;
      const children = node.children.map(render);

      switch (tag) {
        case "bold":
          return h("strong", children);
        case "italic":
          return h("em", children);
        case "underline":
          return h("u", children);
        case "strike":
          return h("s", children);
        case "spoiler":
          return h(
            "span",
            {
              class:
                "rounded-sm bg-foreground/80 text-transparent transition hover:bg-foreground/10 hover:text-inherit focus:bg-foreground/10 focus:text-inherit",
              tabindex: 0,
            },
            children,
          );
        case "code":
          return h("code", { class: "rounded-sm bg-foreground/10 px-1" }, children);
        case "block":
          return h(
            "pre",
            {
              class: "my-1 overflow-x-auto rounded-sm border bg-foreground/5 p-2 text-xs",
            },
            [h("code", children)],
          );
        case "link":
          return h(
            "a",
            {
              href,
              target: "_blank",
              rel: "noopener noreferrer",
              class: "text-blue-700 hover:underline dark:text-blue-400",
            },
            children,
          );
        case "mention":
          return h(
            "span",
            {
              class:
                "rounded-sm bg-blue-500/20 px-0.5 font-medium text-blue-800 dark:text-blue-300",
            },
            children,
          );
        case "time":
          return h("span", { class: "rounded-sm bg-foreground/10 px-0.5" }, [
            date(Number(node.children[0]), format),
          ]);
        case "emoji": {
          const name = String(node.children[0]);

          return href
            ? h("img", {
                src: href,
                alt: name,
                title: name,
                referrerpolicy: "no-referrer",
                class: "inline size-[1.375em] object-contain align-bottom",
              })
            : (emoji.value?.get(name.slice(1, -1)) ?? name);
        }
        case "heading":
          return h(
            "p",
            { class: ["font-bold", ["text-xl", "text-lg", "text-base"][level - 1]] },
            children,
          );
        case "small":
          return h("p", { class: "text-xs text-muted-foreground" }, children);
        case "quote":
          return h("blockquote", { class: "border-s-4 ps-2" }, children);
        case "item":
          return h(
            "p",
            { style: { paddingInlineStart: `${level + 1}em`, textIndent: "-1em" } },
            children,
          );
      }
    }

    return () =>
      h("div", { class: "whitespace-pre-wrap" }, parseMarkdown(props.text).map(render));
  },
});
