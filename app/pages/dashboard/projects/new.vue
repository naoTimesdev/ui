<template>
  <h1 class="text-xl font-semibold">{{ $t("project.add") }}</h1>
  <div class="flex flex-wrap items-center gap-3">
    <UISelect
      v-if="managed.length > 1"
      v-model="serverId"
      class="max-w-full"
      :aria-label="$t('nav.server')"
    >
      <option v-for="server in managed" :key="server.id" :value="server.id">
        {{ server.name }}
      </option>
    </UISelect>
    <UISelect
      v-if="sources.length > 1"
      v-model="source"
      :aria-label="$t('project.source')"
    >
      <option v-for="item in sources" :key="item" :value="item">
        {{ SOURCES[item] }}
      </option>
    </UISelect>
    <SearchInput
      v-model="search"
      class="max-w-xl"
      autofocus
      :loading="pending"
      :label="$t('project.searchIn', { source: SOURCES[source] })"
    />
  </div>

  <LoadingBlocks
    v-if="pending && !results?.length"
    class="grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
    :count="6"
    block="h-30"
  />
  <ul
    v-else-if="results?.length"
    class="grid gap-3 transition-opacity sm:grid-cols-2 xl:grid-cols-3"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <li v-for="item in results" :key="item.id">
      <button
        type="button"
        class="flex size-full gap-3 rounded-lg border bg-card p-3 text-start text-sm transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        @click="choose(item)"
      >
        <img
          v-if="item.image && !item.nsfw"
          :src="item.image"
          alt=""
          loading="lazy"
          referrerpolicy="no-referrer"
          class="h-24 w-17 shrink-0 rounded-sm bg-muted object-cover"
        />
        <span v-else class="h-24 w-17 shrink-0 rounded-sm bg-muted" />
        <span class="flex min-w-0 flex-col gap-1">
          <span class="line-clamp-3 font-semibold wrap-anywhere">{{ item.title }}</span>
          <span class="text-xs text-muted-foreground">
            {{
              [$t(`project.types.${item.format}`), item.releaseDate?.year]
                .filter(Boolean)
                .join(" · ")
            }}
          </span>
        </span>
      </button>
    </li>
  </ul>
  <EmptyState
    v-if="results?.length === 0 && !pending"
    icon="i-lucide-search"
    :text="$t('project.nothingFound')"
  />

  <UIDialog v-model:open="isOpen" :title="chosen?.title ?? ''">
    <form v-if="chosen" class="flex flex-col gap-4" @submit.prevent="create.submit">
      <UIField
        v-if="needsCount"
        v-model="count"
        :label="$t('episode.count', { unit: unitInText })"
        type="number"
        min="1"
        max="2000"
        required
      />
      <template v-else-if="canQuickStartParts">
        <UIField
          v-model="startParts"
          :label="$t('project.startParts', { unit: unitInText })"
          type="number"
          min="1"
          max="100"
          required
        />
        <UIField
          v-if="Number(startParts) > 1"
          v-model="partPrefix"
          :label="$t('episode.titlePrefix')"
          :hint="partPrefixPreview"
          maxlength="100"
        />
      </template>
      <UIField
        v-model="date"
        :label="
          $t(
            chosen && usesAiringWording(chosen.format)
              ? 'project.startDate'
              : 'project.releaseDate',
          )
        "
        type="date"
        :required="needsDate"
      />
      <label v-if="hasDiscord" class="flex items-center gap-2 text-sm">
        <input v-model="wantsRole" type="checkbox" class="size-4 accent-primary" />
        {{ $t("project.createRole") }}
      </label>
      <p class="text-sm">{{ $t("project.addTo", { server: server?.name }) }}</p>
      <FormError :text="create.error.value" />
      <DialogActions
        :pending="create.pending.value"
        :action="$t('common.add')"
        @cancel="isOpen = false"
      />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const SOURCES = { ANILIST: "Anilist", TMDB: "TMDB", VNDB: "VNDB" } as const;
type Source = keyof typeof SOURCES;

const { t, locale } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

const managed = computed(() =>
  servers.servers.filter(({ id }) => servers.isAtLeast(id, "MANAGER")),
);
const serverId = ref("");
const server = computed(() => managed.value.find(({ id }) => id === serverId.value));
const hasDiscord = computed(() =>
  server.value?.integrations.some(({ kind }) => kind === "DISCORD_GUILD"),
);
const wantsRole = ref(true);

const sources = shallowRef<Source[]>(["ANILIST"]);
const source = ref<Source>("ANILIST");
const search = ref("");
const results = shallowRef<FoundMedia[]>();
const pending = ref(false);
let latest = 0;

const isOpen = ref(false);
const chosen = shallowRef<FoundMedia>();
const { unitInText } = useUnit(() => ({ kind: chosen.value?.format ?? "SERIES" }));
const MULTI_PART_OPTIONAL_KINDS = new Set<string>([
  "GAMES",
  "VISUAL_NOVEL",
  "BOOKS",
  "LIGHT_NOVEL",
  "OVA",
  "MOVIES",
]);
const count = ref("");
const date = ref("");
const startParts = ref("1");
const partPrefix = ref("");
// The server only fills in what Anilist knows, the others always have one episode
const needsCount = computed(
  () => source.value === "ANILIST" && chosen.value?.totalCount === null,
);
const canQuickStartParts = computed(
  () =>
    !needsCount.value &&
    Boolean(chosen.value && MULTI_PART_OPTIONAL_KINDS.has(chosen.value.format)),
);
const partPrefixPreview = computed(() => {
  const clean = partPrefix.value.trim();

  if (!clean) {
    return undefined;
  }

  const total = Math.max(1, Math.min(100, Number(startParts.value) || 1));
  const samples = Array.from(
    { length: Math.min(total, 3) },
    (_, i) => `${clean} ${i + 1}`,
  );

  return total > 3 ? `${samples.join(", ")}, …` : samples.join(", ");
});
const needsDate = computed(
  () => source.value === "ANILIST" && !chosen.value?.releaseDate?.day,
);

/** The first day as the source says it, to only send another one */
function knownDate({ releaseDate }: FoundMedia) {
  return releaseDate?.year && releaseDate.month && releaseDate.day
    ? [releaseDate.year, releaseDate.month, releaseDate.day]
        .map((part) => String(part).padStart(2, "0"))
        .join("-")
    : "";
}

async function find() {
  const query = search.value.trim();
  const current = ++latest;

  if (!query) {
    results.value = undefined;

    return;
  }

  pending.value = true;

  try {
    const found = await auth.request(SearchMediaQuery, {
      query,
      anilist: source.value === "ANILIST",
      tmdb: source.value === "TMDB",
      vndb: source.value === "VNDB",
    });

    // Typing on makes older answers useless
    if (current === latest) {
      const { anilist, tmdb, vndb } = found.search;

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

function choose(item: FoundMedia) {
  chosen.value = item;
  count.value = item.format === "SERIES" ? "12" : "1";
  date.value = knownDate(item);
  startParts.value = "1";
  partPrefix.value = "";
  create.error.value = undefined;
  isOpen.value = true;
}

const create = useSubmit(async () => {
  if (!chosen.value) {
    return;
  }

  const { createProject } = await auth.request(CreateProjectMutation, {
    server: serverId.value,
    input: {
      locale: locale.value,
      metadata: {
        id: chosen.value.id,
        kind: source.value,
        ...(needsCount.value && { totalCount: Number(count.value) }),
        ...(date.value &&
          date.value !== knownDate(chosen.value) && {
            startDate: new Date(date.value).toISOString(),
          }),
      },
      assignees: [],
      createDiscordRole: Boolean(hasDiscord.value && wantsRole.value),
    },
  });

  if (canQuickStartParts.value) {
    const totalParts = Math.max(1, Math.min(100, Number(startParts.value) || 1));
    const cleanPrefix = partPrefix.value.trim();

    if (totalParts > 1) {
      await auth.request(AddEpisodesMutation, {
        id: createProject.id,
        items: Array.from({ length: totalParts - 1 }, (_, i) => {
          const number = i + 2;

          return {
            number,
            ...(cleanPrefix && { title: `${cleanPrefix} ${number}` }),
          };
        }),
      });
    }

    if (cleanPrefix) {
      await auth.request(UpdateProjectMutation, {
        id: createProject.id,
        input: { progress: [{ number: 1, title: `${cleanPrefix} 1` }] },
      });
    }
  }

  if (
    hasDiscord.value &&
    wantsRole.value &&
    !createProject.integrations.some(({ kind }) => kind === "DISCORD_ROLE")
  ) {
    fail(new Error(t("project.roleFailed")));
  }

  await navigateTo(`/dashboard/projects/${createProject.id}?staff`);
});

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
onMounted(async () => {
  try {
    sources.value = (await auth.request(SearchSourcesQuery)).search.sources;
  } catch (error) {
    fail(error);
  }
});
useHead({ title: () => t("project.add") });
</script>
