<template>
  <div class="flex flex-col gap-4">
    <div
      v-if="episode.title || episode.airDate || episode.delayReason || episode.releaseUrl"
      class="text-sm"
    >
      <p class="text-muted-foreground">
        {{ episode.title }}
        <template v-if="episode.title && episode.airDate"> · </template>
        <EpisodeWhen :episode />
      </p>
      <p v-if="episode.delayReason" class="text-yellow-700 dark:text-yellow-400">
        {{ $t("project.delay", { reason: episode.delayReason }) }}
      </p>
      <p v-if="episode.releaseUrl"><ReleaseLink :url="episode.releaseUrl" /></p>
    </div>
    <ul class="flex flex-col border-b text-sm">
      <li v-for="{ role, finished } in episode.statuses" :key="role.key" class="border-t">
        <label class="flex items-center gap-3 py-2.5">
          <!-- It only changes once the server has saved it -->
          <input
            type="checkbox"
            class="size-4 shrink-0 accent-primary"
            :checked="finished"
            :disabled="!servers.canMark(project, role.key)"
            @click.prevent="$emit('mark', role.key, !finished)"
          />
          <span class="grow" :class="{ 'text-muted-foreground line-through': finished }">
            {{ roleName(role) }}
          </span>
          <span class="text-end wrap-anywhere text-muted-foreground">
            {{ people.get(role.key) ?? "-" }}
          </span>
        </label>
      </li>
    </ul>
    <div v-if="servers.canRelease(project)" class="flex gap-2">
      <UIButton
        :variant="ready && !episode.finished ? 'default' : 'outline'"
        :disabled="pending"
        @click="$emit('release')"
      >
        {{ $t(episode.finished ? "progress.unrelease" : "progress.release") }}
      </UIButton>
      <UIButton variant="ghost" @click="$emit('edit')">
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
}>();

defineEmits<{ mark: [role: string, finished: boolean]; release: []; edit: [] }>();

const servers = useServers();
const roleName = useRoleName();
const ready = computed(() => episode.statuses.every(({ finished }) => finished));
const people = computed(
  () => new Map(project.assignees.map(({ role, user }) => [role.key, user?.username])),
);
</script>
