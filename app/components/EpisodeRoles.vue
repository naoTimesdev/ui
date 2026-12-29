<template>
  <ul class="flex flex-wrap gap-1.5">
    <li v-for="status in episode.statuses" :key="status.role.key">
      <component
        :is="servers.canMark(project, status) ? 'button' : 'span'"
        v-bind="
          servers.canMark(project, status)
            ? { type: 'button', 'aria-pressed': status.finished }
            : {}
        "
        :title="describe(status)"
        class="inline-flex min-h-8 items-center gap-1 rounded-sm border px-2 text-xs font-semibold"
        :class="[
          status.finished
            ? 'border-border text-muted-foreground'
            : color(status.role.key),
          servers.canMark(project, status)
            ? 'transition hover:brightness-90 focus-visible:ring-2 focus-visible:ring-ring dark:hover:brightness-125'
            : 'border-dashed',
        ]"
        @click="toggle(status)"
      >
        <Icon
          v-if="status.finished"
          name="i-lucide-check"
          class="size-3.5 motion-safe:animate-in motion-safe:zoom-in-50"
        />
        {{ status.role.key }}
        <span class="sr-only">
          {{ describe(status) }},
          {{ status.finished ? $t("progress.done") : $t("progress.notDone") }}
        </span>
      </component>
    </li>
  </ul>
</template>

<script setup lang="ts">
const { project, episode } = defineProps<{
  project: Project;
  episode: Episode;
}>();
const emit = defineEmits<{ mark: [role: string, finished: boolean] }>();

const servers = useServers();
const roleName = useRoleName();

const color = (key: string) =>
  RoleColorPalette[key as keyof typeof RoleColorPalette] ?? RoleColorFallback;

function describe(status: Episode["statuses"][number]) {
  return [roleName(status.role), doerOf(project, status)?.username]
    .filter(Boolean)
    .join(": ");
}

function toggle(status: Episode["statuses"][number]) {
  if (servers.canMark(project, status)) {
    emit("mark", status.role.key, !status.finished);
  }
}
</script>
