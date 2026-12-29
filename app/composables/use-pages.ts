interface PageOf<T> {
  nodes: T[];
  pageInfo: { total: number; perPage: number; nextCursor: string | null };
}

/** A long list, one page at a time */
export function usePages<T>(fetch: (cursor?: string) => Promise<PageOf<T>>) {
  const { fail } = useNotice();
  const rows = shallowRef<T[]>([]);
  const page = ref(0);
  const count = ref(1);
  const pending = ref(true);
  // The API only tells where the next page starts, so this keeps the ones before
  const cursors = shallowRef<(string | undefined)[]>([undefined]);
  const hasNext = computed(() => page.value + 1 < cursors.value.length);

  let latest = 0;

  async function open(to = 0) {
    const current = ++latest;

    pending.value = true;

    try {
      const { nodes, pageInfo } = await fetch(cursors.value[to]);

      // Typing on makes older answers useless
      if (current === latest) {
        rows.value = nodes;
        page.value = to;
        count.value = Math.ceil(pageInfo.total / pageInfo.perPage);
        cursors.value = [
          ...cursors.value.slice(0, to + 1),
          ...(pageInfo.nextCursor ? [pageInfo.nextCursor] : []),
        ];
      }
    } catch (error) {
      if (current === latest) {
        fail(error);
      }
    } finally {
      if (current === latest) {
        pending.value = false;
      }
    }
  }

  /** Load the page again without an entry that was deleted. No page can start with that one anymore */
  const reloadWithout = (id: string) => open(cursors.value.includes(id) ? 0 : page.value);

  return { rows, page, count, hasNext, pending, open, reloadWithout };
}
