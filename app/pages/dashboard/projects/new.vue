<template>
  <div class="flex flex-wrap items-center gap-3">
    <h1 class="me-auto text-xl font-semibold">{{ $t("project.add") }}</h1>
    <UISelect
      v-if="managed.length > 1"
      v-model="serverId"
      class="max-w-full"
      :aria-label="$t('nav.server')"
    >
      <option v-for="item in managed" :key="item.id" :value="item.id">
        {{ item.name }}
      </option>
    </UISelect>
  </div>

  <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_27rem]">
    <!-- A phone shows one of the two -->
    <div class="flex min-w-0 flex-col gap-4" :class="{ 'max-lg:hidden': chosen }">
      <SearchInput
        ref="searchInput"
        v-model="search"
        class="max-w-none"
        autofocus
        :loading="pending"
        :label="$t('project.searchTitle')"
      />
      <FilterButtons
        v-model="kind"
        class="self-start"
        :label="$t('project.kind')"
        :options="kinds"
      />
      <LoadingBlocks
        v-if="pending && !results?.length"
        class="gap-3"
        :count="5"
        block="h-26"
      />
      <ul
        v-else-if="found.length"
        class="flex flex-col gap-3 transition-opacity"
        :class="{ 'opacity-60': pending }"
        :aria-busy="pending"
      >
        <li v-for="item in found" :key="item.id">
          <button
            type="button"
            :aria-pressed="item === chosen"
            class="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-start text-sm transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            :class="{ 'border-primary bg-primary/5': item === chosen }"
            @click="chosen = item"
          >
            <img
              v-if="item.image && !item.nsfw"
              :src="item.image"
              alt=""
              loading="lazy"
              referrerpolicy="no-referrer"
              class="h-20 w-14 shrink-0 rounded-sm bg-muted object-cover"
            />
            <span v-else class="h-20 w-14 shrink-0 rounded-sm bg-muted" />
            <span class="flex min-w-0 flex-col items-start gap-1">
              <span class="line-clamp-2 font-semibold wrap-anywhere">{{
                item.title
              }}</span>
              <span
                v-if="otherTitles(item).length"
                class="line-clamp-2 text-xs wrap-anywhere text-muted-foreground"
              >
                {{ otherTitles(item).join(" · ") }}
              </span>
              <span class="text-xs text-muted-foreground">{{ describe(item) }}</span>
              <UIBadge v-if="known.has(originOf(item))">{{
                $t("project.isKnown")
              }}</UIBadge>
            </span>
          </button>
        </li>
      </ul>
      <EmptyState
        v-else-if="results"
        icon="i-lucide-search"
        :text="$t('project.nothingFound')"
      />
    </div>

    <NewProject
      v-if="chosen && server"
      :key="`${server.id}-${chosen.source}-${chosen.id}`"
      class="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto"
      :media="chosen"
      :server
      :known="known.get(originOf(chosen))"
      @created="findKnown"
      @back="chosen = undefined"
      @again="startAgain"
    />
    <UIPanel v-else-if="found.length" class="max-lg:hidden">
      <EmptyState icon="i-lucide-mouse-pointer-click" :text="$t('project.chooseOne')" />
    </UIPanel>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const PROVIDER_KINDS = {
  ANILIST: "PVD_ANILIST",
  TMDB: "PVD_TMDB",
  VNDB: "PVD_VNDB",
} as const;

const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

const managed = computed(() =>
  servers.servers.filter(({ id }) => servers.isAtLeast(id, "MANAGER")),
);
const serverId = ref("");
const server = computed(() => managed.value.find(({ id }) => id === serverId.value));

const sources = shallowRef<FoundMedia["source"][]>(["ANILIST"]);
const kind = ref<FoundKind>("ANIME");
const source = computed(() => FOUND_KINDS[kind.value]);
const searchInput = useTemplateRef("searchInput");
const search = ref("");
const results = shallowRef<FoundMedia[]>();
const found = computed(
  () => results.value?.filter((item) => foundKind(item) === kind.value) ?? [],
);
const chosen = shallowRef<FoundMedia>();
const pending = ref(false);
let latest = 0;

const kinds = computed(() =>
  (Object.keys(FOUND_KINDS) as FoundKind[])
    .filter((value) => sources.value.includes(FOUND_KINDS[value]))
    .map((value) => ({
      value,
      text: t(`project.kinds.${value}`),
      count:
        results.value && FOUND_KINDS[value] === source.value
          ? results.value.filter((item) => foundKind(item) === value).length
          : undefined,
    })),
);

/** The projects of the server for everything that was found, by where they come from */
const known = shallowRef(new Map<string, string>());
const originOf = (item: FoundMedia) => `${PROVIDER_KINDS[item.source]}:${item.id}`;

function describe(item: FoundMedia) {
  return [
    t(`project.types.${item.format}`),
    item.totalCount &&
      item.totalCount > 1 &&
      t("project.size", {
        n: item.totalCount,
        unit: t(`project.units.${item.format}`).toLowerCase(),
      }),
    item.releaseDate?.year,
  ]
    .filter(Boolean)
    .join(" · ");
}

async function find() {
  const query = search.value.trim();
  const current = ++latest;

  if (!query) {
    results.value = undefined;
    pending.value = false;

    return;
  }

  pending.value = true;

  try {
    const answer = await auth.request(SearchMediaQuery, {
      query,
      anilist: source.value === "ANILIST",
      tmdb: source.value === "TMDB",
      vndb: source.value === "VNDB",
    });

    // Typing on makes older answers useless
    if (current === latest) {
      const { anilist, tmdb, vndb } = answer.search;

      results.value = anilist ?? tmdb ?? vndb ?? [];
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

/** Only a hint, so nothing happens if it cannot be loaded */
async function findKnown() {
  const items = results.value;
  const wanted = serverId.value;

  if (!items?.length || !wanted) {
    return;
  }

  const answer = await auth
    .request(KnownProjectsQuery, {
      server: wanted,
      integrations: items.map((item) => ({
        id: item.id,
        kind: PROVIDER_KINDS[item.source],
      })),
    })
    .catch(() => undefined);

  if (answer && wanted === serverId.value) {
    known.value = new Map([
      ...known.value,
      ...answer.projects.nodes.flatMap(({ id, integrations }) =>
        integrations.map((item) => [`${item.kind}:${item.id}`, id] as const),
      ),
    ]);
  }
}

async function startAgain() {
  chosen.value = undefined;
  search.value = "";
  await nextTick();
  searchInput.value?.$el.querySelector("input")?.focus();
}

// The list of servers can still be on its way
watchImmediate(managed, (list) => {
  const active = list.find(({ id }) => id === servers.active?.id);

  serverId.value ||= (active ?? list[0])?.id ?? "";
});
// Every search goes to another website, so wait until the typing stops
watchDebounced(search, find, { debounce: 500 });
watch(source, () => {
  results.value = undefined;
  void find();
});
watch(results, findKnown);
watch(serverId, () => {
  known.value = new Map();
  void findKnown();
});
onMounted(async () => {
  try {
    sources.value = (await auth.request(SearchSourcesQuery)).search.sources;
  } catch (error) {
    fail(error);
  }
});
useHead({ title: () => t("project.add") });
</script>
