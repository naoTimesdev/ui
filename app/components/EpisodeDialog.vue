<template>
  <UIDialog
    v-model:open="open"
    :title="$t('project.episodeNumber', { n: episode?.number })"
  >
    <form v-if="episode" class="flex flex-col gap-4" @submit.prevent="save.submit">
      <UIField
        v-if="servers.canManage(project)"
        v-model="airs"
        :label="$t('episode.airs')"
        type="datetime-local"
        :required="episode.airDate !== null"
      />
      <UIField
        v-model="delay"
        :label="$t('episode.delay')"
        :hint="$t('episode.delayHint')"
      />
      <FormError :text="save.error.value ?? remove.error.value" />
      <DialogActions
        :pending="save.pending.value || remove.pending.value"
        @cancel="open = false"
      >
        <UIButton
          v-if="servers.canManage(project)"
          variant="ghost"
          class="mr-auto"
          :disabled="remove.pending.value"
          @click="remove.submit"
        >
          {{ $t(isSure ? "episode.removeSure" : "common.remove") }}
        </UIButton>
      </DialogActions>
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
const { project, episode } = defineProps<{
  project: ProjectDetail;
  episode?: Episode;
}>();
const emit = defineEmits<{ change: [project: ProjectDetail] }>();

const auth = useAuth();
const servers = useServers();
const open = defineModel<boolean>("open", { required: true });
const airs = ref("");
const delay = ref("");
const isSure = ref(false);

const save = useSubmit(async () => {
  if (!episode) {
    return;
  }

  const reason = delay.value.trim();
  const change = {
    number: episode.number,
    // Staff may only explain a delay, so nothing else can be in there
    ...(airs.value !== toLocalInput(episode.airDate) && {
      aired: new Date(airs.value).toISOString(),
    }),
    ...(reason !== (episode.delayReason ?? "") &&
      (reason ? { delayReason: reason } : { unsetDelay: true })),
  };

  if (Object.keys(change).length > 1) {
    const { updateProject } = await auth.request(UpdateProjectMutation, {
      id: project.id,
      input: { progress: [change] },
    });

    emit("change", updateProject);
  }

  open.value = false;
});

const remove = useSubmit(async () => {
  if (!isSure.value) {
    isSure.value = true;

    return;
  }

  if (episode) {
    const { updated } = await auth.request(RemoveEpisodesMutation, {
      id: project.id,
      episodes: [episode.number],
    });

    emit("change", updated);
    open.value = false;
  }
});

watch(open, () => {
  save.error.value = undefined;
  remove.error.value = undefined;
  isSure.value = false;
  airs.value = toLocalInput(episode?.airDate ?? null);
  delay.value = episode?.delayReason ?? "";
});
</script>
