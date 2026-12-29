<template>
  <div class="flex flex-wrap items-center gap-3">
    <h1 class="me-auto text-xl font-semibold">{{ $t("nav.tasks") }}</h1>
    <FilterButtons v-model="todo" :label="$t('project.quickFilter')" :options />
  </div>
  <p v-if="todo === 'STUCK'" class="text-sm text-muted-foreground">
    {{ $t("task.stuckHint") }}
  </p>
  <LoadingBlocks v-if="pending && !items" :count="6" block="h-16" />
  <EmptyState
    v-else-if="!items"
    icon="i-lucide-triangle-alert"
    :text="$t('project.failed')"
  >
    <UIButton icon="refresh-cw" variant="outline" @click="load">
      {{ $t("common.retry") }}
    </UIButton>
  </EmptyState>
  <EmptyState
    v-else-if="items.length === 0"
    icon="i-lucide-circle-check"
    :text="$t('task.none')"
  />
  <UIPanel v-else flush>
    <ul class="divide-y transition-opacity" :class="{ 'opacity-60': pending }">
      <TaskRow
        v-for="item in items"
        :key="`${item.project.id} ${item.progress.number}`"
        :item
        :show-server="!servers.active"
        :mine="loaded === 'MINE'"
        :stuck="loaded === 'STUCK'"
      />
    </ul>
  </UIPanel>
  <p v-if="items && total > items.length" class="text-sm text-muted-foreground">
    {{ $t("task.first", { n: items.length, total }) }}
  </p>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

type Todo = "MINE" | "RELEASE" | "STUCK";

const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

const todo = ref<Todo>("MINE");
const options = computed(() => [
  { value: "MINE" as const, text: t("project.quickFilters.MINE") },
  { value: "RELEASE" as const, text: t("project.quickFilters.READY") },
  ...((servers.active ? [servers.active] : servers.servers).some(({ id }) =>
    servers.isAtLeast(id, "MANAGER"),
  )
    ? [{ value: "STUCK" as const, text: t("task.stuck") }]
    : []),
]);

const items = shallowRef<EpisodeItem[]>();
/** What `items` was asked for */
const loaded = ref<Todo>("MINE");
const total = ref(0);
const pending = ref(true);
let latest = 0;

async function load() {
  const current = ++latest;
  const wanted = todo.value;

  pending.value = true;

  try {
    const { episodes } = await auth.request(EpisodesQuery, {
      serverIds: servers.activeId ? [servers.activeId] : null,
      todo: wanted,
      limit: 100,
    });

    if (current === latest) {
      items.value = episodes.nodes;
      total.value = episodes.total;
      loaded.value = wanted;
    }
  } catch (error) {
    if (current === latest) {
      items.value = undefined;
      fail(error);
    }
  } finally {
    if (current === latest) {
      pending.value = false;
    }
  }
}

watch([() => servers.activeId, todo], load);
// Not for managers of another server
watch(options, (all) => {
  if (!all.some(({ value }) => value === todo.value)) {
    todo.value = "MINE";
  }
});
onMounted(load);

useHead({ title: () => t("nav.tasks") });
</script>
