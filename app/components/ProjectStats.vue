<template>
  <dl v-if="stats?.total !== 0" class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
    <div
      v-for="{ label, icon, value } in cards"
      :key="label"
      class="flex flex-col-reverse justify-end gap-1 rounded-lg border bg-card px-4 py-3 sm:px-5 sm:py-4"
    >
      <dt class="text-xs text-muted-foreground sm:text-sm">{{ label }}</dt>
      <dd class="flex items-center justify-between text-2xl font-bold tabular-nums">
        <span
          v-if="loading"
          role="status"
          :aria-label="$t('common.loading')"
          class="h-7 w-12 rounded bg-muted motion-safe:animate-pulse"
        />
        <template v-else>{{ value?.toLocaleString(locale) ?? "–" }}</template>
        <Icon :name="icon" class="size-5 text-muted-foreground" />
      </dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
const { t, locale } = useI18n();
const auth = useAuth();
const servers = useServers();
const stats = shallowRef<ResultOf<typeof ProjectStatsQuery>["projectStats"]>();
const loading = ref(true);
let latest = 0;

const cards = computed(() => [
  {
    label: t("stats.ongoing"),
    icon: "i-lucide-clapperboard",
    value: stats.value?.ongoing,
  },
  {
    label: t("stats.waiting"),
    icon: "i-lucide-hourglass",
    value: stats.value?.waitingItems,
  },
  {
    label: t("stats.released"),
    icon: "i-lucide-send",
    value: stats.value?.releasedItems,
  },
  {
    label: t("stats.finished"),
    icon: "i-lucide-circle-check",
    value: stats.value?.finished,
  },
]);

async function load() {
  const current = ++latest;
  loading.value = true;
  // Without them the projects still work, and those tell what is wrong
  const found = await auth
    .request(ProjectStatsQuery, {
      serverIds: servers.activeId ? [servers.activeId] : null,
    })
    .catch(() => undefined);

  if (current === latest) {
    stats.value = found?.projectStats;
    loading.value = false;
  }
}

watch(() => servers.activeId, load);
onMounted(load);
defineExpose({ load });
</script>
