<template>
  <article
    class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-lg border bg-card p-4 transition-colors hover:border-muted-foreground/40"
    :class="{ 'xl:col-span-2': project.parts && !episode?.finished }"
  >
    <NuxtLink
      :to="link"
      class="self-start sm:row-span-2"
      tabindex="-1"
      aria-hidden="true"
    >
      <img
        :src="imageUrl(project.poster.image.url)"
        alt=""
        loading="lazy"
        class="h-28 w-20 rounded-md bg-muted object-cover sm:h-36 sm:w-26"
      />
    </NuxtLink>
    <div class="flex min-w-0 flex-col gap-3">
      <div>
        <h2 class="font-semibold wrap-break-word">
          <NuxtLink :to="link" class="underline-offset-4 hover:underline">
            {{ project.title }}
          </NuxtLink>
        </h2>
        <p class="mt-0.5 text-xs text-muted-foreground">
          <template v-if="showServer">{{ project.creator.name }} · </template>
          <template v-if="!episode">{{ $t("project.noEpisodes") }}</template>
          <template v-else-if="episode.finished">{{
            $t(isSingle(project) ? "project.isReleased" : "project.allReleased")
          }}</template>
          <template v-else-if="project.parts">
            {{ $t(`project.types.${project.kind}`) }} ·
            {{ $t("project.releasedCount", { n: progress.done, count: progress.total }) }}
          </template>
          <template v-else>
            <template v-if="isSingle(project)">
              {{ episode.title ?? $t(`project.types.${project.kind}`) }}
            </template>
            <template v-else-if="episode.title">
              {{ episode.title }} ({{ episode.number }}/{{ project.count }})
            </template>
            <template v-else>
              {{
                $t("project.episode", { unit, n: episode.number, count: project.count })
              }}
            </template>
            <template v-if="episode.scheduledAt">
              · <EpisodeWhen :episode :kind="project.kind" />
            </template>
          </template>
        </p>
        <p
          v-if="episode?.delayReason && !episode.finished && !project.parts"
          class="mt-1 flex gap-1.5 text-xs text-yellow-700 dark:text-yellow-400"
        >
          <Icon name="i-lucide-clock-alert" class="mt-0.5 size-3 shrink-0" />
          {{ $t("project.delay", { reason: episode.delayReason }) }}
        </p>
        <p
          v-if="
            episode && !episode.finished && !project.parts && project.predictedRelease
          "
          class="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"
          :title="etaSourceTitle"
        >
          <Icon name="i-lucide-sparkles" class="size-3 shrink-0" />
          <span>{{
            $t("predictor.eta", {
              range: formatEtaRange(project.predictedRelease, locale),
            })
          }}</span>
        </p>
      </div>
      <ProgressBar v-if="episode" :done="progress.done" :total="progress.total" />
    </div>
    <div
      v-if="project.parts && !episode?.finished"
      class="col-span-2 divide-y self-start rounded-md border sm:col-span-1"
    >
      <EpisodeRow
        v-for="part in project.parts"
        :key="part.number"
        :project
        :episode="part"
        :pending
        no-edit
        @mark="(role, done) => mark(part.number, role, done)"
        @release="part.finished ? release(part, false) : ask(part)"
      />
    </div>
    <div
      v-else-if="episode && !episode.finished"
      class="col-span-2 flex flex-wrap items-end justify-end gap-3 sm:col-span-1 sm:self-end"
    >
      <EpisodeRoles
        class="flex-1 basis-40"
        :project
        :episode
        @mark="(role, done) => mark(episode!.number, role, done)"
      />
      <UIButton
        icon="send"
        v-if="servers.canRelease(project, episode)"
        size="sm"
        class="h-8"
        :variant="ready ? 'default' : 'outline'"
        :disabled="pending"
        @click="ask(episode)"
      >
        {{ $t("progress.release") }}
      </UIButton>
    </div>
    <ReleaseDialog
      v-model:open="isReleasing"
      :project
      :episode="releasing"
      :pending
      :release
    />
  </article>
</template>

<script setup lang="ts">
const props = defineProps<{ project: ProjectWithCurrent; showServer: boolean }>();
const emit = defineEmits<{ change: [project: ProjectWithCurrent] }>();

const { t, te, locale } = useI18n();
const servers = useServers();
const { unit } = useUnit(() => props.project);
const etaSourceTitle = computed(() => {
  const source = props.project.predictedRelease?.source;

  if (!source) {
    return undefined;
  }

  const key = `predictor.source.${source}`;

  return te(key) ? t("predictor.sourceTooltip", { source: t(key) }) : source;
});
const link = computed(() => `/dashboard/projects/${props.project.id}`);
const episode = computed(() => props.project.progress[0]);
const ready = computed(() => episode.value?.statuses.every(({ finished }) => finished));

// The episodes before this one, as in the text above it. Without episodes it is what the staff has done
const progress = computed(() => {
  const { count, parts } = props.project;
  const { number = 1, finished = false, statuses = [] } = episode.value ?? {};

  if (finished) {
    return { done: 1, total: 1 };
  }

  if (parts) {
    return { done: parts.filter((part) => part.finished).length, total: parts.length };
  }

  return isSingle(props.project)
    ? {
        done: statuses.filter((status) => status.finished).length,
        total: statuses.length,
      }
    : { done: number - 1, total: count };
});

const isReleasing = ref(false);
// The next episode takes the place of this one, while the dialog still closes
const releasing = shallowRef<Episode>();

function ask(item: Episode) {
  releasing.value = item;
  isReleasing.value = true;
}

const { pending, mark, release } = useProgress(
  toRef(props, "project"),
  (episodes, updated) => {
    const current = episodes.find(({ finished }) => !finished) ?? episodes.at(-1);

    emit("change", {
      ...props.project,
      updated,
      progress: current ? [current] : [],
      parts: props.project.parts && episodes,
    });
  },
);
</script>
