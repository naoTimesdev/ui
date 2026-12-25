<template>
  <ul class="flex flex-wrap gap-1.5">
    <li v-for="{ role, finished } in episode.statuses" :key="role.key">
      <component
        :is="servers.canMark(project, role.key) ? 'button' : 'span'"
        v-bind="
          servers.canMark(project, role.key)
            ? { type: 'button', 'aria-pressed': finished }
            : {}
        "
        :title="describe(role)"
        class="inline-flex min-h-8 items-center gap-1 rounded-sm border px-2 text-xs font-semibold"
        :class="[
          finished ? 'border-border text-muted-foreground' : color(role.key),
          servers.canMark(project, role.key)
            ? 'transition hover:brightness-90 focus-visible:ring-2 focus-visible:ring-ring dark:hover:brightness-125'
            : 'border-dashed',
        ]"
        @click="toggle(role.key, finished)"
      >
        <Icon
          v-if="finished"
          name="i-lucide-check"
          class="size-3.5 motion-safe:animate-in motion-safe:zoom-in-50"
        />
        {{ role.key }}
        <span class="sr-only">
          {{ describe(role) }},
          {{ finished ? $t("progress.done") : $t("progress.notDone") }}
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

function describe(role: { key: string; name: string }) {
  const person = project.assignees.find((item) => item.role.key === role.key)?.user;

  return [roleName(role), person?.username].filter(Boolean).join(": ");
}

function toggle(role: string, finished: boolean) {
  if (servers.canMark(project, role)) {
    emit("mark", role, !finished);
  }
}
</script>
