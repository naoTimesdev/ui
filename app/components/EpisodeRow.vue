<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3">
    <div class="w-full sm:w-48">
      <p class="text-sm font-semibold wrap-anywhere">{{ entryName(episode) }}</p>
      <p class="text-xs text-muted-foreground"><EpisodeWhen :episode /></p>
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
    <div v-if="servers.canRelease(project)" class="ms-auto flex items-center gap-2">
      <UIButton
        size="icon"
        variant="ghost"
        class="size-8"
        :aria-label="$t('episode.edit', { name: entryName(episode) })"
        @click="$emit('edit')"
      >
        <Icon name="i-lucide-pencil" class="size-4" />
      </UIButton>
      <UIButton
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
}>();

defineEmits<{ mark: [role: string, finished: boolean]; release: []; edit: [] }>();

const servers = useServers();
const ready = computed(() => episode.statuses.every(({ finished }) => finished));
</script>
