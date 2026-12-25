<template>
  <article class="flex gap-4 rounded-md border p-4">
    <NuxtLink :to="link" class="shrink-0" tabindex="-1" aria-hidden="true">
      <img
        :src="imageUrl(project.poster.image.url)"
        alt=""
        loading="lazy"
        class="h-24 w-17 rounded-sm bg-muted object-cover"
      />
    </NuxtLink>
    <div class="flex min-w-0 grow flex-col gap-2">
      <div>
        <h2 class="font-semibold wrap-break-word">
          <NuxtLink :to="link" class="underline-offset-4 hover:underline">
            {{ project.title }}
          </NuxtLink>
        </h2>
        <p class="text-xs text-muted-foreground">
          <template v-if="showServer">{{ project.creator.name }} · </template>
          <template v-if="!episode">{{ $t("project.noEpisodes") }}</template>
          <template v-else-if="episode.finished">{{
            $t(isSingle(project) ? "project.isReleased" : "project.allReleased")
          }}</template>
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
            <template v-if="episode.airDate"> · <EpisodeWhen :episode /></template>
          </template>
        </p>
        <p
          v-if="episode?.delayReason && !episode.finished"
          class="mt-1 text-xs text-yellow-700 dark:text-yellow-400"
        >
          {{ $t("project.delay", { reason: episode.delayReason }) }}
        </p>
      </div>
      <div v-if="episode && !episode.finished" class="flex flex-wrap items-center gap-3">
        <EpisodeRoles
          :project
          :episode
          @mark="(role, done) => mark(episode!.number, role, done)"
        />
        <UIButton
          v-if="servers.canRelease(project)"
          size="sm"
          class="h-8"
          :variant="ready ? 'default' : 'outline'"
          :disabled="pending"
          @click="ask"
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
    </div>
  </article>
</template>

<script setup lang="ts">
const props = defineProps<{ project: ProjectWithCurrent; showServer: boolean }>();
const emit = defineEmits<{ change: [project: ProjectWithCurrent] }>();

const servers = useServers();
const { unit } = useUnit(() => props.project);
const link = computed(() => `/dashboard/projects/${props.project.id}`);
const episode = computed(() => props.project.progress[0]);
const ready = computed(() => episode.value?.statuses.every(({ finished }) => finished));

const isReleasing = ref(false);
// The next episode takes the place of this one, while the dialog still closes
const releasing = shallowRef<Episode>();

function ask() {
  releasing.value = episode.value;
  isReleasing.value = true;
}

const { pending, mark, release } = useProgress(
  toRef(props, "project"),
  (episodes, updated) => {
    const current = episodes.find(({ finished }) => !finished) ?? episodes.at(-1);

    emit("change", { ...props.project, updated, progress: current ? [current] : [] });
  },
);
</script>
