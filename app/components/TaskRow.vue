<template>
  <li class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
    <div class="min-w-0 grow basis-60">
      <p class="text-sm font-semibold wrap-anywhere">
        <NuxtLink
          :to="`/dashboard/projects/${item.project.id}`"
          class="underline-offset-4 hover:underline"
        >
          {{ fullName(item.project, episode) }}
        </NuxtLink>
      </p>
      <p class="text-xs text-muted-foreground">
        {{
          [showServer && item.project.creator.name, stuck && waitingFor]
            .filter(Boolean)
            .join(" · ")
        }}
        <EpisodeWhen class="block" :episode :kind="item.project.kind" />
        <span v-if="stuck" class="block">
          {{ $t("task.lastChange", { date: day(item.project.updated) }) }}
        </span>
      </p>
      <p v-if="episode.delayReason" class="text-xs text-yellow-700 dark:text-yellow-400">
        {{ $t("project.delay", { reason: episode.delayReason }) }}
      </p>
    </div>
    <div class="ms-auto flex flex-wrap items-center justify-end gap-2">
      <template v-if="mine">
        <label
          v-for="{ role, finished } in own"
          :key="role.key"
          class="flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm transition-colors hover:bg-accent"
        >
          <!-- It only changes once the server has saved it -->
          <input
            type="checkbox"
            class="size-4 accent-primary"
            :checked="finished"
            @change="toggle($event, role.key, finished)"
          />
          <span :class="finished && 'text-muted-foreground line-through'">
            {{ roleName(role) }}
          </span>
        </label>
      </template>
      <EpisodeRoles
        v-else
        :project="item.project"
        :episode
        @mark="(role, done) => mark(episode.number, role, done)"
      />
      <UIButton
        v-if="ready && servers.canRelease(item.project, episode)"
        :icon="episode.finished ? 'undo-2' : 'send'"
        :variant="episode.finished ? 'ghost' : 'default'"
        size="sm"
        :disabled="pending"
        @click="episode.finished ? release(episode, false) : (isReleasing = true)"
      >
        {{ $t(episode.finished ? "progress.unrelease" : "progress.release") }}
      </UIButton>
    </div>
    <ReleaseDialog
      v-model:open="isReleasing"
      :project="item.project"
      :episode
      :pending
      :release
    />
  </li>
</template>

<script setup lang="ts">
const { item, mine, stuck } = defineProps<{
  item: EpisodeItem;
  showServer: boolean;
  /** Only the roles of who looks at it */
  mine?: boolean;
  /** Says who it waits for */
  stuck?: boolean;
}>();

const auth = useAuth();
const servers = useServers();
const roleName = useRoleName();
const { t, locale } = useI18n();
const day = (date: string) => new Date(date).toLocaleDateString(locale.value);

/** It stays in the list when it is done, to be able to take it back */
const episode = ref<Episode>(item.progress);
const isReleasing = ref(false);
const own = computed(() =>
  episode.value.statuses.filter(
    (status) => doerOf(item.project, status)?.id === auth.user?.id,
  ),
);
const ready = computed(() => episode.value.statuses.every(({ finished }) => finished));
const waitingFor = computed(() => {
  const names = episode.value.statuses
    .filter(({ finished }) => !finished)
    .map(
      (status) =>
        `${status.role.key} (${doerOf(item.project, status)?.username ?? t("staff.nobody")})`,
    );

  return names.length ? t("task.waitingFor", { names: names.join(", ") }) : undefined;
});

function toggle(event: Event, role: string, finished: boolean) {
  // Not with `preventDefault`, that puts it back after Vue has already changed it
  (event.target as HTMLInputElement).checked = finished;
  mark(episode.value.number, role, !finished);
}

const { pending, mark, release } = useProgress(
  computed(() => item.project),
  (episodes) => {
    episode.value =
      episodes.find(({ number }) => number === episode.value.number) ?? episode.value;
  },
);
</script>
