<template>
  <h1 class="sr-only">{{ $t("nav.projects") }}</h1>
  <NewsUnread />
  <CollabInvites @accepted="refresh" />
  <ProjectStats ref="stats" />
  <div class="flex flex-wrap items-center gap-3">
    <SearchInput v-model="search" :loading="pending" :label="$t('project.search')" />
    <div
      role="group"
      :aria-label="$t('project.status')"
      class="inline-flex rounded-md border bg-muted/60 p-0.5 text-sm"
    >
      <button
        v-for="item in STATUS_FILTERS"
        :key="item"
        type="button"
        :aria-pressed="status === item"
        class="rounded-sm px-3 py-1.5 font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        :class="
          status === item
            ? 'bg-card text-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="status = item"
      >
        {{ $t(`project.statuses.${item}`) }}
      </button>
    </div>
    <div
      role="group"
      :aria-label="$t('project.quickFilter')"
      class="inline-flex rounded-md border bg-muted/60 p-0.5 text-sm"
    >
      <button
        v-for="item in QUICK_FILTERS"
        :key="item"
        type="button"
        :aria-pressed="quickFilter === item"
        class="rounded-sm px-3 py-1.5 font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        :class="
          quickFilter === item
            ? 'bg-card text-foreground shadow-xs'
            : 'text-muted-foreground hover:text-foreground'
        "
        @click="quickFilter = item"
      >
        {{ $t(`project.quickFilters.${item}`) }}
      </button>
    </div>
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
      <div class="grid gap-4 xl:grid-cols-2">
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
    v-else-if="filteredProjects.length"
    class="grid gap-4 transition-opacity xl:grid-cols-2"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <ProjectCard
      v-for="project in filteredProjects"
      :key="project.id"
      :project
      :show-server="!servers.active && servers.servers.length !== 1"
      @change="replace"
    />
  </div>
  <EmptyState
    v-if="!pending && filteredProjects.length === 0"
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

const filteredProjects = computed(() => {
  if (quickFilter.value === "ALL") {
    return projects.value;
  }

  return projects.value.filter((project) => {
    const episode = project.progress[0];

    if (!episode || episode.finished) {
      return false;
    }

    if (quickFilter.value === "READY") {
      return (
        episode.statuses.length > 0 && episode.statuses.every(({ finished }) => finished)
      );
    }

    const userId = auth.user?.id;

    if (!userId) {
      return false;
    }

    return project.assignees.some(
      (assignee) =>
        assignee.user?.id === userId &&
        episode.statuses.some(
          (item) => item.role.key === assignee.role.key && !item.finished,
        ),
    );
  });
});

const groups = computed(() =>
  PROJECT_STATUSES.map((state) => ({
    status: state,
    items: filteredProjects.value.filter((project) => project.status === state),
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
  projects.value = projects.value.map((old) => (old.id === project.id ? project : old));
  stats.value?.load();
}

function refresh() {
  load();
  stats.value?.load();
}

watchDebounced(search, () => load(), { debounce: 250 });
watch([() => servers.activeId, status], () => load());
onMounted(load.bind(undefined, undefined));

useHead({ title: () => t("nav.projects") });
</script>
