<template>
  <div class="flex flex-wrap items-center gap-3">
    <h1 class="text-xl font-semibold">{{ $t("status.header") }}</h1>
    <UIButton
      class="ms-auto"
      size="sm"
      variant="outline"
      icon="refresh-cw"
      :class="{ '[&_svg]:motion-safe:animate-spin': pending }"
      :disabled="pending"
      @click="load"
    >
      {{ $t("status.refresh") }}
    </UIButton>
  </div>

  <LoadingBlocks
    v-if="pending && !status"
    class="sm:grid-cols-2 lg:grid-cols-3"
    :count="6"
    block="h-28"
  />

  <EmptyState
    v-else-if="failed && !status"
    icon="i-lucide-triangle-alert"
    :text="$t('status.failed')"
  >
    <UIButton icon="refresh-cw" variant="outline" @click="load">
      {{ $t("common.retry") }}
    </UIButton>
  </EmptyState>

  <template v-else-if="status">
    <UIPanel :title="$t('status.server.header')">
      <dl class="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <div class="rounded-lg border bg-background px-4 py-3">
          <dt class="text-xs text-muted-foreground">
            {{ $t("status.server.version") }}
          </dt>
          <dd class="mt-1 flex items-baseline gap-2">
            <span class="text-xl font-bold tabular-nums">
              v{{ status.serverInfo.version }}
            </span>
            <code
              v-if="shortCommit"
              class="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
              :title="status.serverInfo.commit"
            >
              {{ shortCommit }}
            </code>
          </dd>
        </div>
        <div class="rounded-lg border bg-background px-4 py-3">
          <dt class="text-xs text-muted-foreground">
            {{ $t("status.server.uptime") }}
          </dt>
          <dd class="mt-1 text-xl font-bold tabular-nums">
            {{ uptimeLabel }}
          </dd>
        </div>
        <div class="rounded-lg border bg-background px-4 py-3">
          <dt class="text-xs text-muted-foreground">
            {{ $t("status.server.startedAt") }}
          </dt>
          <dd class="mt-1 text-sm font-medium tabular-nums">
            {{ new Date(status.serverInfo.startedAt).toLocaleString(locale) }}
          </dd>
        </div>
      </dl>
    </UIPanel>

    <UIPanel :title="$t('status.predictor.header')">
      <div class="flex flex-wrap items-center gap-3">
        <UIBadge :accent="status.predictorInfo.loaded">
          {{
            $t(
              status.predictorInfo.loaded
                ? "status.predictor.loaded"
                : "status.predictor.notLoaded",
            )
          }}
        </UIBadge>
        <p class="text-sm text-muted-foreground">
          {{
            $t(
              status.predictorInfo.loaded
                ? "status.predictor.loadedHint"
                : "status.predictor.notLoadedHint",
            )
          }}
        </p>
      </div>
      <dl
        v-if="status.predictorInfo.loaded"
        class="mt-4 grid grid-cols-2 gap-3 sm:max-w-lg sm:gap-4"
      >
        <div class="rounded-lg border bg-background px-4 py-3">
          <dt class="text-xs text-muted-foreground">
            {{ $t("status.predictor.samples") }}
          </dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums">
            {{ status.predictorInfo.sampleCount.toLocaleString(locale) }}
          </dd>
        </div>
        <div class="rounded-lg border bg-background px-4 py-3">
          <dt class="text-xs text-muted-foreground">
            {{ $t("status.predictor.projects") }}
          </dt>
          <dd class="mt-1 text-2xl font-bold tabular-nums">
            {{ status.predictorInfo.projectCount.toLocaleString(locale) }}
          </dd>
        </div>
      </dl>
    </UIPanel>

    <UIPanel :title="$t('status.images.header')" flush>
      <MissingImages kind="projects" :total="status.projectStats.total" />
      <MissingImages kind="servers" :total="status.servers.pageInfo.total" />
      <MissingImages kind="users" :total="status.users.pageInfo.total" />
    </UIPanel>

    <section class="flex flex-col gap-3">
      <h2 class="text-sm font-semibold text-muted-foreground">
        {{ $t("status.projectsHeader") }}
      </h2>
      <dl class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <div
          v-for="card in projectCards"
          :key="card.label"
          class="flex flex-col-reverse justify-end gap-1 rounded-lg border bg-card px-4 py-3 sm:px-5 sm:py-4"
        >
          <dt class="text-xs text-muted-foreground sm:text-sm">{{ card.label }}</dt>
          <dd class="flex items-center justify-between text-2xl font-bold tabular-nums">
            {{ card.value.toLocaleString(locale) }}
            <Icon :name="card.icon" class="size-5 text-muted-foreground" />
          </dd>
        </div>
      </dl>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="text-sm font-semibold text-muted-foreground">
        {{ $t("status.directoryHeader") }}
      </h2>
      <dl class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:max-w-2xl">
        <NuxtLink
          to="/dashboard/servers"
          class="flex flex-col-reverse justify-end gap-1 rounded-lg border bg-card px-4 py-3 transition-colors hover:border-muted-foreground/40 sm:px-5 sm:py-4"
        >
          <dt class="text-xs text-muted-foreground sm:text-sm">
            {{ $t("nav.allServers") }}
          </dt>
          <dd class="flex items-center justify-between text-2xl font-bold tabular-nums">
            {{ status.servers.pageInfo.total.toLocaleString(locale) }}
            <Icon name="i-lucide-server" class="size-5 text-muted-foreground" />
          </dd>
        </NuxtLink>
        <NuxtLink
          to="/dashboard/users"
          class="flex flex-col-reverse justify-end gap-1 rounded-lg border bg-card px-4 py-3 transition-colors hover:border-muted-foreground/40 sm:px-5 sm:py-4"
        >
          <dt class="text-xs text-muted-foreground sm:text-sm">
            {{ $t("nav.users") }}
          </dt>
          <dd class="flex items-center justify-between text-2xl font-bold tabular-nums">
            {{ status.users.pageInfo.total.toLocaleString(locale) }}
            <Icon name="i-lucide-users" class="size-5 text-muted-foreground" />
          </dd>
        </NuxtLink>
      </dl>
    </section>
  </template>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();
const { fail } = useNotice();

const status = shallowRef<ServerStatus>();
const pending = ref(true);
const failed = ref(false);
const now = ref(Date.now());

useIntervalFn(() => {
  now.value = Date.now();
}, 1000);

const shortCommit = computed(() => {
  const commit = status.value?.serverInfo.commit;

  if (!commit || commit === "unknown") {
    return undefined;
  }

  return commit.slice(0, 7);
});

const pad = (n: number) => String(n).padStart(2, "0");

const uptimeLabel = computed(() => {
  const started = status.value?.serverInfo.startedAt;

  if (!started) {
    return "–";
  }

  const totalSeconds = Math.max(
    0,
    Math.floor((now.value - new Date(started).getTime()) / 1000),
  );
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return days > 0
    ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
});

const projectCards = computed(() => {
  const stats = status.value?.projectStats;

  if (!stats) {
    return [];
  }

  return [
    {
      label: t("status.totalProjects"),
      icon: "i-lucide-folder",
      value: stats.total,
    },
    {
      label: t("stats.ongoing"),
      icon: "i-lucide-clapperboard",
      value: stats.ongoing,
    },
    {
      label: t("stats.finished"),
      icon: "i-lucide-circle-check",
      value: stats.finished,
    },
    {
      label: t("stats.waiting"),
      icon: "i-lucide-hourglass",
      value: stats.waitingItems,
    },
    {
      label: t("stats.released"),
      icon: "i-lucide-send",
      value: stats.releasedItems,
    },
  ];
});

async function load() {
  pending.value = true;

  try {
    status.value = await auth.request(ServerStatusQuery);
    failed.value = false;
  } catch (error) {
    failed.value = true;
    fail(error);
  } finally {
    pending.value = false;
  }
}

onMounted(load);
useHead({ title: () => t("status.header") });
</script>
