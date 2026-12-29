<template>
  <UIDialog
    v-model:open="open"
    :title="isSingle(project) ? project.title : `${unit} ${episode?.number}`"
  >
    <template v-if="episode && choosing">
      <p class="text-sm">
        {{ $t("episode.someoneElse", { role: roleName(choosing.role) }) }}
      </p>
      <PersonSearch
        :server-id="project.creator.id"
        :people
        :current="substitutes[choosing.role.key]?.id"
        :nobody="$t('episode.asProject', { name: holder(choosing) })"
        @choose="choose"
      />
      <UIButton
        icon="arrow-left"
        variant="outline"
        class="self-start"
        @click="choosing = undefined"
      >
        {{ $t("common.back") }}
      </UIButton>
    </template>
    <form v-else-if="episode" class="flex flex-col gap-4" @submit.prevent="save.submit">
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
      />
      <label v-if="moved && later.length" class="flex items-center gap-2 text-sm">
        <input v-model="movesLater" type="checkbox" class="size-4 accent-primary" />
        {{ $t("episode.moveLater", { n: later.length }) }}
      </label>
      <UIButton
        v-if="servers.canManage(project) && episode.scheduledManually && provider"
        icon="refresh-cw"
        size="sm"
        variant="ghost"
        class="self-start"
        :disabled="follow.pending.value"
        @click="follow.submit"
      >
        {{ $t("episode.follow", { source: provider }) }}
      </UIButton>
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
      <fieldset v-if="servers.canManage(project)" class="flex flex-col gap-2 text-sm">
        <legend class="mb-2 font-medium">{{ $t("episode.staff") }}</legend>
        <button
          v-for="status in episode.statuses"
          :key="status.role.key"
          type="button"
          class="flex items-center justify-between gap-3 rounded-md border px-3 py-2 text-start transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
          @click="choosing = status"
        >
          <span class="text-muted-foreground">{{ roleName(status.role) }}</span>
          <span
            class="min-w-0 wrap-anywhere"
            :class="substitutes[status.role.key] && 'font-semibold'"
          >
            {{ substitutes[status.role.key]?.username ?? holder(status) }}
          </span>
        </button>
      </fieldset>
      <FormError :text="save.error.value ?? remove.error.value ?? follow.error.value" />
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
const movesLater = ref(false);
const provider = computed(() => providerOf(project));
const roleName = useRoleName();
type Status = Episode["statuses"][number];
/** Who does a role only in this episode */
const substitutes = ref<Record<string, Person | null>>({});
const choosing = shallowRef<Status>();
const people = shallowRef<Person[]>([]);
/** Who has it in the project */
const holder = ({ role }: Status) =>
  project.assignees.find((item) => item.role.key === role.key)?.user?.username ??
  t("staff.nobody");

function choose(person?: Person) {
  if (choosing.value) {
    substitutes.value[choosing.value.role.key] = person ?? null;
    choosing.value = undefined;
  }
}
/** By how many milliseconds the date was changed */
const moved = computed(() =>
  airs.value && episode?.scheduledAt && airs.value !== toLocalInput(episode.scheduledAt)
    ? new Date(airs.value).getTime() - new Date(episode.scheduledAt).getTime()
    : 0,
);
const later = computed(() =>
  project.progress.flatMap(({ number, finished, scheduledAt }) =>
    episode && number > episode.number && !finished && scheduledAt
      ? [{ number, scheduledAt }]
      : [],
  ),
);

const save = useSubmit(async () => {
  if (!episode) {
    return;
  }

  const reason = delay.value.trim();
  const statuses = episode.statuses.flatMap(({ role, substitute }) => {
    const chosen = substitutes.value[role.key]?.id ?? null;

    return chosen === (substitute?.id ?? null)
      ? []
      : [{ role: role.key, substitute: chosen }];
  });
  const change = {
    number: episode.number,
    // Staff may only change the delay and the link, so nothing else can be in there
    ...(title.value.trim() !== (episode.title ?? "") && { title: title.value }),
    ...(airs.value !== toLocalInput(episode.scheduledAt) &&
      (airs.value
        ? { scheduledAt: new Date(airs.value).toISOString() }
        : { unsetSchedule: true })),
    ...(reason !== (episode.delayReason ?? "") &&
      (reason ? { delayReason: reason } : { unsetDelay: true })),
    ...(url.value.trim() !== (episode.releaseUrl ?? "") && {
      releaseUrl: url.value.trim(),
    }),
    ...(statuses.length > 0 && { statuses }),
  };

  if (Object.keys(change).length > 1) {
    const clearedDelay = Boolean(episode.delayReason && !reason);
    const previousDelay = episode.delayReason;
    const projectId = project.id;
    const epNumber = episode.number;
    const { updateProject } = await auth.request(UpdateProjectMutation, {
      id: project.id,
      input: {
        progress: [
          change,
          ...(movesLater.value && moved.value ? later.value : []).map((item) => ({
            number: item.number,
            scheduledAt: new Date(
              new Date(item.scheduledAt).getTime() + moved.value,
            ).toISOString(),
          })),
        ],
      },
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

/** Take the date from where the project came from again */
const follow = useSubmit(async () => {
  if (!episode) {
    return;
  }

  const { number } = episode;
  const { updateProject } = await auth.request(UpdateProjectMutation, {
    id: project.id,
    input: { syncMetadata: true, progress: [{ number, followSource: true }] },
  });

  emit("change", updateProject);

  if (updateProject.progress.find((item) => item.number === number)?.scheduledManually) {
    throw new Error(t("episode.followFailed", { source: provider.value }));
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

watch(open, async (isOpen) => {
  choosing.value = undefined;
  substitutes.value = Object.fromEntries(
    episode?.statuses.map(({ role, substitute }) => [role.key, substitute]) ?? [],
  );
  save.error.value = undefined;
  remove.error.value = undefined;
  follow.error.value = undefined;
  isSure.value = false;
  movesLater.value = false;
  title.value = episode?.title ?? "";
  airs.value = toLocalInput(episode?.scheduledAt ?? null);
  delay.value = episode?.delayReason ?? "";
  url.value = episode?.releaseUrl ?? "";

  if (isOpen && servers.canManage(project)) {
    try {
      const found = await auth.request(PeopleQuery, { id: project.creator.id });

      people.value = found.servers.nodes[0]?.people ?? [];
    } catch (error) {
      fail(error);
    }
  }
});
</script>
