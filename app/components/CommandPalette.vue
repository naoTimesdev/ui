<template>
  <DialogRoot v-model:open="open">
    <DialogTrigger as-child>
      <button
        type="button"
        class="flex h-9 min-w-9 items-center justify-center gap-2 rounded-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden 2xl:px-2"
        :aria-label="$t('nav.jump')"
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Icon name="i-lucide-search" class="size-5" />
        <kbd class="hidden text-xs text-muted-foreground 2xl:block" dir="ltr">{{
          SHORTCUT
        }}</kbd>
      </button>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-40 bg-black/60" />
      <DialogContent
        class="fixed top-[10dvh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95"
        :aria-describedby="undefined"
      >
        <DialogTitle class="sr-only">{{ $t("nav.jump") }}</DialogTitle>
        <ListboxRoot
          ref="list"
          :dir="localeProperties.dir as Direction"
          highlight-on-hover
        >
          <div class="flex items-center gap-3 border-b px-4">
            <Icon
              :name="pending ? 'i-lucide-loader-circle' : 'i-lucide-search'"
              class="size-4 shrink-0 text-muted-foreground"
              :class="{ 'motion-safe:animate-spin': pending }"
            />
            <ListboxFilter
              v-model="search"
              auto-focus
              class="h-12 min-w-0 grow bg-transparent text-sm outline-hidden placeholder:text-muted-foreground"
              :placeholder="$t('nav.jump')"
              :aria-label="$t('nav.jump')"
            />
          </div>
          <ListboxContent class="max-h-[60dvh] overflow-y-auto p-2" :aria-busy="pending">
            <ListboxGroup v-for="group in groups" :key="group.name">
              <ListboxGroupLabel
                class="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground"
              >
                {{ group.name }}
              </ListboxGroupLabel>
              <ListboxItem
                v-for="item in group.items"
                :key="item.id"
                :value="item.id"
                class="flex min-h-10 cursor-pointer items-center gap-3 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                @select="jump(item)"
              >
                <Icon :name="item.icon" class="size-4 shrink-0 text-muted-foreground" />
                <span class="min-w-0 grow wrap-anywhere">{{ item.name }}</span>
                <span
                  v-if="item.hint"
                  class="max-w-[40%] truncate text-xs text-muted-foreground"
                  >{{ item.hint }}</span
                >
              </ListboxItem>
            </ListboxGroup>
            <p v-if="groups.length === 0 && !pending" class="p-3 text-sm">
              {{ $t("project.nothingFound") }}
            </p>
          </ListboxContent>
        </ListboxRoot>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<script setup lang="ts">
import type { Direction } from "reka-ui";

interface Item {
  id: string;
  name: string;
  icon: string;
  to: string;
  hint?: string;
  /** Opens the page for this server */
  server?: string;
}

const { pages } = defineProps<{ pages: { to: string; name: string; icon: string }[] }>();

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

const { t, localeProperties } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

const list = useTemplateRef("list");
const open = ref(false);
const search = ref("");
const projects = shallowRef<Project[]>([]);
const pending = ref(false);
let latest = 0;

const groups = computed(() => {
  const query = search.value.trim().toLowerCase();
  const matching = (items: Item[]) =>
    items.filter(({ name }) => name.toLowerCase().includes(query));

  // Projects take a moment, so they come last: nothing moves while someone chooses
  return [
    {
      name: t("nav.pages"),
      items: matching(pages.map((page) => ({ ...page, id: page.to }))),
    },
    {
      name: t("nav.servers"),
      items: matching(
        servers.servers.map(({ id, name }) => ({
          id,
          name,
          icon: "i-lucide-server",
          to: "/dashboard",
          server: id,
        })),
      ),
    },
    {
      name: t("nav.projects"),
      items: projects.value.map(({ id, title, creator }) => ({
        id,
        name: title,
        icon: "i-lucide-clapperboard",
        to: `/dashboard/projects/${id}`,
        hint: servers.servers.length > 1 ? creator.name : undefined,
      })),
    },
  ].filter(({ items }) => items.length > 0);
});

async function find() {
  const query = search.value.trim();
  const request = ++latest;

  if (!query) {
    projects.value = [];
    pending.value = false;

    return;
  }

  try {
    const { projects: found } = await auth.request(ProjectsQuery, { search: query });

    // Typing on makes older answers useless
    if (request === latest) {
      projects.value = found.nodes;
      await nextTick();

      // The list only does this while typing, and then these were not there yet
      if (!list.value?.highlightedElement?.isConnected) {
        list.value?.highlightFirstItem();
      }
    }
  } catch (error) {
    if (request === latest) {
      fail(error);
    }
  } finally {
    if (request === latest) {
      pending.value = false;
    }
  }
}

function jump({ to, server }: Item) {
  open.value = false;

  if (server) {
    servers.activeId = server;
  }

  void navigateTo(to);
}

watch(search, (text) => {
  pending.value = text.trim() !== "";
});
watchDebounced(search, find, { debounce: 250 });
watch(open, () => {
  search.value = "";
});
useEventListener("keydown", (event: KeyboardEvent) => {
  if (
    event.key.toLowerCase() === "k" &&
    (event.metaKey || event.ctrlKey) &&
    !event.shiftKey &&
    !event.altKey
  ) {
    event.preventDefault();
    open.value = !open.value;
  }
});
</script>
