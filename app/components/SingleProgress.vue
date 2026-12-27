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
        episode.title ||
        episode.scheduledAt ||
        episode.delayReason ||
        episode.releaseUrl ||
        (!episode.finished && project.predictedRelease)
      "
      class="px-4 py-3 text-sm sm:px-5"
    >
      <p v-if="episode.title || episode.scheduledAt" class="text-muted-foreground">
        {{ episode.title }}
        <template v-if="episode.title && episode.scheduledAt"> · </template>
        <EpisodeWhen :episode :kind="project.kind" />
      </p>
      <p
        v-if="!episode.finished && project.predictedRelease"
        class="flex items-center gap-1.5 text-xs text-muted-foreground"
        :title="etaSourceTitle"
      >
        <Icon name="i-lucide-sparkles" class="size-3.5 shrink-0" />
        <span>{{
          $t("predictor.eta", {
            range: formatEtaRange(project.predictedRelease, locale),
          })
        }}</span>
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
          <span
            v-if="roleEstimates?.get(role.key)"
            class="shrink-0 text-xs text-muted-foreground/80 tabular-nums"
            :title="roleEstimateTitle(roleEstimates.get(role.key)!)"
          >
            {{ formatRoleEstimate(roleEstimates.get(role.key)!, locale) }}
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
const { project, episode, roleEstimates } = defineProps<{
  project: ProjectDetail;
  episode: Episode;
  pending: boolean;
  /** The bar of the bulk mode has the buttons then */
  isBulk: boolean;
  roleEstimates?: Map<string, RoleDurationEstimate>;
}>();

const emit = defineEmits<{
  mark: [role: string, finished: boolean];
  release: [];
  edit: [];
}>();

const { t, te, locale } = useI18n();
const servers = useServers();

const etaSourceTitle = computed(() => {
  const source = project.predictedRelease?.source;

  if (!source) {
    return undefined;
  }

  const key = `predictor.source.${source}`;

  return te(key) ? t("predictor.sourceTooltip", { source: t(key) }) : source;
});

function roleEstimateTitle(estimate: RoleDurationEstimate) {
  const key = `predictor.source.${estimate.source}`;

  return te(key) ? t("predictor.sourceTooltip", { source: t(key) }) : estimate.source;
}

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
