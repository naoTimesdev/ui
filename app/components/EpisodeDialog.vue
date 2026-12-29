<template>
  <UIDialog
    v-model:open="open"
    :title="isSingle(project) ? project.title : `${unit} ${episode?.number}`"
  >
    <form v-if="episode" class="flex flex-col gap-4" @submit.prevent="save.submit">
      <UIField
        v-if="servers.canManage(project)"
        v-model="title"
        :label="$t('project.title')"
        :placeholder="isSingle(project) ? undefined : `#${episode.number}`"
        maxlength="128"
      />
      <UIField
        v-if="servers.canManage(project)"
        v-model="airs"
        :label="$t(usesAiringWording(project.kind) ? 'episode.airs' : 'episode.releases')"
        :hint="episode.scheduledManually ? $t('episode.manualHint') : undefined"
        type="datetime-local"
        :required="episode.scheduledAt !== null"
      />
      <UIField
        v-model="delay"
        :label="$t('episode.delay')"
        :hint="$t('episode.delayHint')"
      />
      <UIField
        v-if="episode.finished"
        v-model="url"
        :label="$t('progress.releaseUrl')"
        :hint="$t('progress.releaseUrlHint')"
        type="url"
        placeholder="https://"
        :pattern="LINK_PATTERN"
        maxlength="512"
      />
      <FormError :text="save.error.value ?? remove.error.value" />
      <DialogActions
        :pending="save.pending.value || remove.pending.value"
        @cancel="open = false"
      >
        <UIButton
          v-if="servers.canManage(project) && !isSingle(project)"
          variant="ghost"
          class="me-auto"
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
const { t } = useI18n();
const { tell, fail } = useNotice();
const open = defineModel<boolean>("open", { required: true });
const { unit } = useUnit(() => project);
const title = ref("");
const airs = ref("");
const delay = ref("");
const url = ref("");
const isSure = ref(false);

const save = useSubmit(async () => {
  if (!episode) {
    return;
  }

  const reason = delay.value.trim();
  const change = {
    number: episode.number,
    // Staff may only change the delay and the link, so nothing else can be in there
    ...(title.value.trim() !== (episode.title ?? "") && { title: title.value }),
    ...(airs.value !== toLocalInput(episode.scheduledAt) && {
      scheduledAt: new Date(airs.value).toISOString(),
    }),
    ...(reason !== (episode.delayReason ?? "") &&
      (reason ? { delayReason: reason } : { unsetDelay: true })),
    ...(url.value.trim() !== (episode.releaseUrl ?? "") && {
      releaseUrl: url.value.trim(),
    }),
  };

  if (Object.keys(change).length > 1) {
    const clearedDelay = Boolean(episode.delayReason && !reason);
    const previousDelay = episode.delayReason;
    const projectId = project.id;
    const epNumber = episode.number;
    const { updateProject } = await auth.request(UpdateProjectMutation, {
      id: project.id,
      input: { progress: [change] },
    });

    emit("change", updateProject);

    if (clearedDelay && previousDelay) {
      tell(t("episode.delayCleared"), async () => {
        try {
          const { updateProject: restored } = await auth.request(UpdateProjectMutation, {
            id: projectId,
            input: { progress: [{ number: epNumber, delayReason: previousDelay }] },
          });

          emit("change", restored);
        } catch (error) {
          fail(error);
        }
      });
    }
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
      numbers: [episode.number],
    });

    emit("change", updated);
    open.value = false;
  }
});

watch(open, () => {
  save.error.value = undefined;
  remove.error.value = undefined;
  isSure.value = false;
  title.value = episode?.title ?? "";
  airs.value = toLocalInput(episode?.scheduledAt ?? null);
  delay.value = episode?.delayReason ?? "";
  url.value = episode?.releaseUrl ?? "";
});
</script>
