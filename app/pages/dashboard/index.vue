<template>
  <h1 class="sr-only">{{ $t("nav.projects") }}</h1>
  <NewsUnread />
  <CollabInvites @accepted="refresh" />
  <ProjectStats ref="stats" />
  <div class="flex items-center gap-3">
    <SearchInput v-model="search" :loading="pending" :label="$t('project.search')" />
    <UISelect v-model="status" :aria-label="$t('project.status')">
      <option v-for="item in PROJECT_STATUSES" :key="item" :value="item">
        {{ $t(`project.statuses.${item}`) }}
      </option>
    </UISelect>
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
    v-else
    class="grid gap-4 transition-opacity xl:grid-cols-2"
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
const status = ref<ProjectStatus>("ACTIVE");
const projects = shallowRef<ProjectWithCurrent[]>([]);
const total = ref(0);
const cursor = ref<string | null>(null);
const pending = ref(true);
const failed = ref(false);
const stats = useTemplateRef<{ load: () => Promise<void> }>("stats");
let latest = 0;

/** Load the first page, or the one after `after` */
async function load(after?: string) {
  const current = ++latest;

  pending.value = true;

  try {
    const { projects: page } = await auth.request(ProjectsQuery, {
      serverIds: servers.activeId ? [servers.activeId] : null,
      search: search.value.trim() || null,
      status: status.value,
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
