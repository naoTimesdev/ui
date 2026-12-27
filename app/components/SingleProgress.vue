<template>
  <div class="divide-y">
    <div class="flex flex-col gap-2 px-4 py-3 sm:px-5">
      <div class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{{ $t("project.rolesDone", { done: doneCount, total: totalCount }) }}</span>
        <span class="tabular-nums">{{ Math.round(progressPercent) }}%</span>
      </div>
      <ProgressBar :done="doneCount" :total="totalCount" />
    </div>
    <div
      v-if="
        episode.title || episode.scheduledAt || episode.delayReason || episode.releaseUrl
      "
      class="px-4 py-3 text-sm sm:px-5"
    >
      <p class="text-muted-foreground">
        {{ episode.title }}
        <template v-if="episode.title && episode.scheduledAt"> · </template>
        <EpisodeWhen :episode />
      </p>
      <p v-if="episode.delayReason" class="text-yellow-700 dark:text-yellow-400">
        {{ $t("project.delay", { reason: episode.delayReason }) }}
      </p>
      <p v-if="episode.releaseUrl"><ReleaseLink :url="episode.releaseUrl" /></p>
    </div>
    <ul class="divide-y text-sm">
      <li v-for="{ role, finished } in episode.statuses" :key="role.key">
        <label
          class="flex items-center gap-3 px-4 py-3 transition-colors has-enabled:cursor-pointer has-enabled:hover:bg-accent/50 sm:px-5"
        >
          <!-- It only changes once the server has saved it -->
          <input
            type="checkbox"
            class="size-4 shrink-0 accent-primary"
            :checked="finished"
            :disabled="!servers.canMark(project, role.key)"
            @change="toggle($event, role.key, finished)"
          />
          <span
            class="grow transition-colors"
            :class="{ 'text-muted-foreground line-through': finished }"
          >
            {{ roleName(role) }}
          </span>
          <span class="text-end wrap-anywhere text-muted-foreground">
            {{ people.get(role.key) ?? "-" }}
          </span>
        </label>
      </li>
    </ul>
    <div
      v-if="servers.canRelease(project) && !isBulk"
      class="flex gap-2 px-4 py-3 sm:px-5"
    >
      <UIButton
        :icon="episode.finished ? 'undo-2' : 'send'"
        :variant="ready && !episode.finished ? 'default' : 'outline'"
        :disabled="pending"
        @click="$emit('release')"
      >
        {{ $t(episode.finished ? "progress.unrelease" : "progress.release") }}
      </UIButton>
      <UIButton icon="pencil" variant="outline" @click="$emit('edit')">
        {{ $t("episode.editSingle") }}
      </UIButton>
    </div>
  </div>
</template>

<script setup lang="ts">
const { project, episode } = defineProps<{
  project: Project;
  episode: Episode;
  pending: boolean;
  /** The bar of the bulk mode has the buttons then */
  isBulk: boolean;
}>();

const emit = defineEmits<{
  mark: [role: string, finished: boolean];
  release: [];
  edit: [];
}>();

const servers = useServers();

function toggle(event: Event, role: string, finished: boolean) {
  // Not with `preventDefault`, that puts it back after Vue has already changed it
  (event.target as HTMLInputElement).checked = finished;
  emit("mark", role, !finished);
}

const roleName = useRoleName();
const ready = computed(() => episode.statuses.every(({ finished }) => finished));
const totalCount = computed(() => episode.statuses.length);
const doneCount = computed(
  () => episode.statuses.filter(({ finished }) => finished).length,
);
const progressPercent = computed(() =>
  totalCount.value ? (doneCount.value / totalCount.value) * 100 : 0,
);
const people = computed(
  () => new Map(project.assignees.map(({ role, user }) => [role.key, user?.username])),
);
</script>
