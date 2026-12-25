import type { VNode } from "vue";

/** A text of a message, with the Markdown of Discord */
export default defineComponent({
  props: { text: { type: String, required: true } },
  setup(props) {
    const { locale } = useI18n();

    function date(seconds: number) {
      const parsed = new Date(seconds * 1000);

      return Number.isNaN(parsed.getTime()) ? "?" : parsed.toLocaleString(locale.value);
    }

    function render(node: MarkdownNode | string): VNode | string {
      if (typeof node === "string") {
        return node;
      }

      const { tag, level = 0, href } = node;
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
        // shortcut: always the full date, Discord also has short and relative ones
        case "time":
          return h("span", { class: "rounded-sm bg-foreground/10 px-0.5" }, [
            date(Number(node.children[0])),
          ]);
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
