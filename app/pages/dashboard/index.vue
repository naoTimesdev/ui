<template>
  <h1 class="sr-only">{{ $t("nav.projects") }}</h1>
  <NewsUnread />
  <CollabInvites @accepted="refresh" />
  <ProjectStats ref="stats" />
  <div class="flex flex-wrap items-center gap-3">
    <SearchInput v-model="search" :loading="pending" :label="$t('project.search')" />
    <FilterButtons
      v-model="status"
      :label="$t('project.status')"
      :options="
        STATUS_FILTERS.map((value) => ({ value, text: $t(`project.statuses.${value}`) }))
      "
    />
    <FilterButtons
      v-model="quickFilter"
      :label="$t('project.quickFilter')"
      :options="
        QUICK_FILTERS.map((value) => ({
          value,
          text: $t(`project.quickFilters.${value}`),
        }))
      "
    />
    <UIButton
      v-if="canAdd"
      :as="NuxtLink"
      to="/dashboard/projects/new"
      class="ms-auto"
      :aria-label="$t('project.add')"
      icon="plus"
    >
      <span class="hidden sm:inline">{{ $t("project.add") }}</span>
    </UIButton>
  </div>
  <LoadingBlocks
    v-if="pending && projects.length === 0"
    class="xl:grid-cols-2"
    :count="6"
    block="h-44"
  />
  <div
    v-else-if="status === 'ALL' && groups.length"
    class="flex flex-col gap-6 transition-opacity"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <section v-for="group in groups" :key="group.status" class="flex flex-col gap-3">
      <h2 class="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        {{ $t(`project.statuses.${group.status}`) }}
        <UIBadge>{{ group.items.length }}</UIBadge>
      </h2>
      <div class="grid gap-4 xl:grid-flow-dense xl:grid-cols-2">
        <ProjectCard
          v-for="project in group.items"
          :key="project.id"
          :project
          :show-server="!servers.active && servers.servers.length !== 1"
          @change="replace"
        />
      </div>
    </section>
  </div>
  <div
    v-else-if="projects.length"
    class="grid gap-4 transition-opacity xl:grid-flow-dense xl:grid-cols-2"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <ProjectCard
      v-for="project in projects"
      :key="project.id"
      :project
      :show-server="!servers.active && servers.servers.length !== 1"
      @change="replace"
    />
  </div>
  <EmptyState
    v-if="!pending && projects.length === 0"
    :icon="failed ? 'i-lucide-triangle-alert' : 'i-lucide-clapperboard'"
    :text="$t(failed ? 'project.failed' : 'project.none')"
  >
    <UIButton icon="refresh-cw" v-if="failed" variant="outline" @click="load()">
      {{ $t("common.retry") }}
    </UIButton>
    <UIButton
      icon="plus"
      v-else-if="servers.servers.length === 0 && !search"
      :as="NuxtLink"
      to="/dashboard/new"
    >
      {{ $t("server.add") }}
    </UIButton>
  </EmptyState>
  <UIButton
    :icon="pending ? 'loader-circle' : 'chevron-down'"
    v-if="cursor"
    variant="outline"
    class="self-center"
    :class="{ '[&_svg]:motion-safe:animate-spin': pending }"
    :disabled="pending"
    @click="load(cursor)"
  >
    {{ $t("project.more", { n: total - projects.length }) }}
  </UIButton>
</template>

<script setup lang="ts">
import { NuxtLink } from "#components";

definePageMeta({ layout: "dashboard" });

type StatusFilter = ProjectStatus | "ALL";
type QuickFilter = "ALL" | "MINE" | "READY";
const STATUS_FILTERS: StatusFilter[] = ["ALL", ...PROJECT_STATUSES];
const QUICK_FILTERS: QuickFilter[] = ["ALL", "MINE", "READY"];

const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

const canAdd = computed(() =>
  (servers.active ? [servers.active] : servers.servers).some(({ id }) =>
    servers.isAtLeast(id, "MANAGER"),
  ),
);

const search = ref("");
const status = ref<StatusFilter>("ALL");
const quickFilter = ref<QuickFilter>("ALL");
const projects = shallowRef<ProjectWithCurrent[]>([]);
const total = ref(0);
const cursor = ref<string | null>(null);
const pending = ref(true);
const failed = ref(false);
const stats = useTemplateRef<{ load: () => Promise<void> }>("stats");
let latest = 0;

/** If a project that was just changed still belongs to the chosen filter, as the API decides it */
function isWanted(project: ProjectWithCurrent) {
  // The parts of a movie are worked on at the same time
  const open = (project.parts ?? project.progress).filter(({ finished }) => !finished);

  if (quickFilter.value === "ALL") {
    return true;
  }

  if (quickFilter.value === "READY") {
    return open.some(
      ({ statuses }) => statuses.length > 0 && statuses.every(({ finished }) => finished),
    );
  }

  return open.some(({ statuses }) =>
    statuses.some(
      (item) => !item.finished && doerOf(project, item)?.id === auth.user?.id,
    ),
  );
}

const groups = computed(() =>
  PROJECT_STATUSES.map((state) => ({
    status: state,
    items: projects.value.filter((project) => project.status === state),
  })).filter((group) => group.items.length > 0),
);

/** Load the first page, or the one after `after` */
async function load(after?: string) {
  const current = ++latest;

  pending.value = true;

  try {
    const { projects: page } = await auth.request(ProjectsQuery, {
      serverIds: servers.activeId ? [servers.activeId] : null,
      search: search.value.trim() || null,
      status: status.value === "ALL" ? null : status.value,
      todo: ({ ALL: null, MINE: "MINE", READY: "RELEASE" } as const)[quickFilter.value],
      cursor: after,
    });

    // Typing on makes older answers useless
    if (current === latest) {
      projects.value = after ? [...projects.value, ...page.nodes] : page.nodes;
      total.value = page.pageInfo.total;
      cursor.value = page.pageInfo.nextCursor;
      failed.value = false;
    }
  } catch (error) {
    if (current === latest) {
      failed.value = true;
      fail(error);
    }
  } finally {
    if (current === latest) {
      pending.value = false;
    }
  }
}

function replace(project: ProjectWithCurrent) {
  if (isWanted(project)) {
    projects.value = projects.value.map((old) => (old.id === project.id ? project : old));
  } else {
    projects.value = projects.value.filter(({ id }) => id !== project.id);
    total.value--;

    if (projects.value.length === 0 && cursor.value) {
      load();
    }
  }

  stats.value?.load();
}

function refresh() {
  load();
  stats.value?.load();
}

watchDebounced(search, () => load(), { debounce: 250 });
watch([() => servers.activeId, status, quickFilter], () => load());
onMounted(load.bind(undefined, undefined));

useHead({ title: () => t("nav.projects") });
</script>
