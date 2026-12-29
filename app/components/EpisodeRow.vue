<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
    <slot />
    <div class="grow basis-2/3 sm:grow-0 sm:basis-48">
      <p class="text-sm font-semibold wrap-anywhere">{{ entryName(episode) }}</p>
      <p class="text-xs text-muted-foreground">
        <EpisodeWhen :episode :kind="project.kind" />
      </p>
      <p v-if="episode.releaseUrl" class="text-xs">
        <ReleaseLink :url="episode.releaseUrl" />
      </p>
      <p v-if="episode.delayReason" class="text-xs text-yellow-700 dark:text-yellow-400">
        {{ $t("project.delay", { reason: episode.delayReason }) }}
      </p>
    </div>
    <EpisodeRoles
      class="grow"
      :project
      :episode
      @mark="(role, done) => $emit('mark', role, done)"
    />
    <div
      v-if="servers.canRelease(project, episode)"
      class="ms-auto flex items-center gap-2"
    >
      <UIButton
        v-if="!isBulk"
        size="icon"
        variant="ghost"
        class="size-8"
        :aria-label="$t('episode.edit', { name: entryName(episode) })"
        @click="$emit('edit')"
      >
        <Icon name="i-lucide-pencil" class="size-4" />
      </UIButton>
      <UIButton
        :icon="episode.finished ? 'undo-2' : 'send'"
        size="sm"
        class="h-8"
        :variant="ready && !episode.finished ? 'default' : 'outline'"
        :disabled="pending"
        @click="$emit('release')"
      >
        {{ $t(episode.finished ? "progress.unrelease" : "progress.release") }}
      </UIButton>
    </div>
  </div>
</template>

<script setup lang="ts">
const { episode } = defineProps<{
  project: Project;
  episode: Episode;
  pending: boolean;
  /** Nothing is saved yet, so there is nothing else to open */
  isBulk: boolean;
}>();

defineEmits<{ mark: [role: string, finished: boolean]; release: []; edit: [] }>();

const servers = useServers();
const ready = computed(() => episode.statuses.every(({ finished }) => finished));
</script>
