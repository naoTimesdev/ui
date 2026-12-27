<template>
  <template v-if="project">
    <header
      class="relative grid grid-cols-[auto_minmax(0,1fr)] gap-4 overflow-hidden rounded-lg border-2 bg-card p-4 sm:grid-rows-[1fr_auto] sm:gap-x-6 sm:p-6"
      :style="{ borderColor: ring }"
    >
      <img
        :src="imageUrl(project.poster.image.url)"
        alt=""
        class="pointer-events-none absolute inset-0 size-full scale-110 object-cover opacity-20 blur-2xl"
      />
      <img
        :src="imageUrl(project.poster.image.url)"
        alt=""
        class="relative h-36 w-26 shrink-0 rounded-md bg-muted object-cover sm:row-span-2 sm:h-48 sm:w-34"
      />
      <div class="relative flex min-w-0 flex-col gap-1">
        <h1 class="text-xl font-semibold wrap-break-word sm:text-2xl">
          {{ project.title }}
        </h1>
        <p class="text-sm text-muted-foreground">
          {{ project.creator.name }} · {{ $t(`project.types.${project.kind}`) }} ·
          <template v-if="single">
            {{ $t(single.finished ? "project.isReleased" : "project.notReleased") }}
          </template>
          <template v-else>
            {{
              $t("project.releasedCount", {
                n: project.progress.length - open.length,
                count: project.progress.length,
              })
            }}
          </template>
          <template
            v-if="project.status !== 'ACTIVE' && !servers.canChangeStatus(project)"
          >
            · {{ $t(`project.statuses.${project.status}`) }}
          </template>
        </p>
        <p v-if="partners.length" class="text-sm text-muted-foreground">
          {{ $t("embed.card.collabWith", [partners.map(({ name }) => name).join(", ")]) }}
        </p>
        <p
          v-if="project.predictedRelease && (!single || !single.finished) && open.length"
          class="flex items-center gap-1.5 text-xs text-muted-foreground"
          :title="etaSourceTitle"
        >
          <Icon name="i-lucide-sparkles" class="size-3.5 shrink-0" />
          <span>{{
            $t("predictor.eta", {
              range: formatEtaRange(project.predictedRelease, locale),
            })
          }}</span>
        </p>
        <ProgressBar
          v-if="project.progress.length"
          class="my-2 max-w-xl bg-foreground/15"
          v-bind="share"
        />
      </div>
      <div
        v-if="servers.canChangeStatus(project) || project.progress.length"
        class="relative col-span-2 flex flex-wrap gap-2 sm:col-span-1"
      >
        <UIButton
          v-if="project.progress.length"
          size="sm"
          variant="outline"
          icon="copy"
          @click="copySummary"
        >
          {{ $t("project.copySummary") }}
        </UIButton>
        <UISelect
          v-if="servers.canChangeStatus(project)"
          v-model="status"
          class="h-9"
          :disabled="isBusy"
          :aria-label="$t('project.status')"
        >
          <option v-for="item in PROJECT_STATUSES" :key="item" :value="item">
            {{ $t(`project.statuses.${item}`) }}
          </option>
        </UISelect>
        <ProjectEditDialog
          v-if="servers.canChangeStatus(project) && servers.canManage(project)"
          :project
          @change="project = $event"
        >
          <UIButton size="sm" variant="outline" icon="pencil">
            {{ $t("common.edit") }}
          </UIButton>
        </ProjectEditDialog>
        <CollabDialog
          v-if="
            servers.canChangeStatus(project) &&
            servers.canManage(project) &&
            servers.isAtLeast(project.creator.id, 'MANAGER')
          "
          :project
          :partners
          @change="load"
        >
          <UIButton size="sm" variant="outline" icon="handshake">
            {{ $t("collab.header") }}
          </UIButton>
        </CollabDialog>
        <ConfirmDialog
          v-if="
            servers.canChangeStatus(project) &&
            servers.isAtLeast(project.creator.id, 'MANAGER')
          "
          :title="$t('project.deleteTitle', { title: project.title })"
          :text="$t('project.deleteText')"
          :action="$t('project.delete')"
          :run="remove"
        >
          <UIButton size="sm" variant="danger" icon="trash-2">
            {{ $t("common.remove") }}
          </UIButton>
        </ConfirmDialog>
      </div>
    </header>

    <div
      class="grid items-start gap-6"
      :class="{ 'lg:grid-cols-[minmax(0,1fr)_20rem]': !single }"
    >
      <UIPanel :title="single ? $t('project.progress') : unit" flush>
        <template #actions>
          <label v-if="canChange" class="flex items-center gap-2 text-sm">
            <input v-model="silent" type="checkbox" class="size-4 accent-primary" />
            {{ $t("progress.silent") }}
          </label>
          <UIButton
            v-if="canChange && !bulk.isActive.value && project.progress.length > 0"
            size="sm"
            variant="outline"
            icon="list-checks"
            @click="startBulk"
          >
            {{ $t("bulk.header") }}
          </UIButton>
          <template v-if="servers.canManage(project) && !bulk.isActive.value">
            <UIButton
              icon="refresh-cw"
              v-if="provider"
              size="sm"
              variant="ghost"
              :disabled="isBusy"
              @click="change({ syncMetadata: true })"
            >
              {{ $t("episode.sync", { source: provider }) }}
            </UIButton>
            <AddEpisodesDialog :project @change="project = $event">
              <UIButton icon="plus" size="sm" variant="outline">
                {{ $t("episode.add", { unit: unitInText }) }}
              </UIButton>
            </AddEpisodesDialog>
            <StaffDialog
              v-if="single"
              v-model:open="isStaffing"
              :project
              @change="project = $event"
            >
              <UIButton icon="users" size="sm" variant="outline">{{
                $t("staff.edit")
              }}</UIButton>
            </StaffDialog>
          </template>
        </template>
        <template v-if="single">
          <BulkBar v-if="bulk.isActive.value" :project :bulk :numbers="[single.number]" />
          <SingleProgress
            :project
            :episode="bulk.shown(single)"
            :pending
            :is-bulk="bulk.isActive.value"
            :role-estimates="roleEstimates"
            @mark="(role, done) => markOne(single!, role, done)"
            @release="releaseOne(single)"
            @edit="edit(single)"
          />
        </template>
        <template v-else>
          <BulkBar
            v-if="bulk.isActive.value"
            :project
            :bulk
            :numbers="(open.length ? open : released).map(({ number }) => number)"
          />
          <p
            v-if="open.length === 0"
            class="px-4 py-6 text-center text-sm text-muted-foreground sm:px-5"
          >
            {{
              $t(project.progress.length ? "project.allReleased" : "project.noEpisodes")
            }}
          </p>
          <EpisodeRow
            v-for="episode in open"
            :key="episode.number"
            :project
            :episode="bulk.shown(episode)"
            :pending
            :is-bulk="bulk.isActive.value"
            :class="{ 'bg-primary/5': bulk.isChanged(episode.number) }"
            @mark="(role, done) => markOne(episode, role, done)"
            @release="releaseOne(episode)"
            @edit="edit(episode)"
          >
            <input
              v-if="bulk.isActive.value"
              v-model="bulk.selected.value"
              type="checkbox"
              class="size-4 accent-primary"
              :value="episode.number"
              :aria-label="$t('bulk.select', { name: entryName(episode) })"
            />
          </EpisodeRow>
          <details v-if="open.length < project.progress.length">
            <summary class="mx-4 my-3 sm:mx-5">
              {{ $t("project.released", { n: project.progress.length - open.length }) }}
            </summary>
            <EpisodeRow
              v-for="episode in released"
              :key="episode.number"
              :project
              :episode="bulk.shown(episode)"
              :pending
              :is-bulk="bulk.isActive.value"
              class="border-t"
              :class="{ 'bg-primary/5': bulk.isChanged(episode.number) }"
              @mark="(role, done) => markOne(episode, role, done)"
              @release="releaseOne(episode)"
              @edit="edit(episode)"
            >
              <input
                v-if="bulk.isActive.value"
                v-model="bulk.selected.value"
                type="checkbox"
                class="size-4 accent-primary"
                :value="episode.number"
                :aria-label="$t('bulk.select', { name: entryName(episode) })"
              />
            </EpisodeRow>
          </details>
        </template>
      </UIPanel>

      <UIPanel v-if="!single" :title="$t('project.staff')" flush>
        <template #actions>
          <StaffDialog
            v-if="servers.canManage(project)"
            v-model:open="isStaffing"
            :project
            @change="project = $event"
          >
            <UIButton
              icon="pencil"
              size="sm"
              variant="outline"
              :aria-label="$t('staff.edit')"
            >
              {{ $t("common.edit") }}
            </UIButton>
          </StaffDialog>
        </template>
        <dl class="divide-y text-sm">
          <div
            v-for="{ role, user } in project.assignees"
            :key="role.key"
            class="flex items-baseline justify-between gap-4 px-4 py-2.5 sm:px-5"
          >
            <dt class="text-muted-foreground">
              {{ roleName(role) }}
              <span
                v-if="roleEstimates.get(role.key)"
                class="ms-1.5 text-xs text-muted-foreground/75 tabular-nums"
                :title="roleEstimateTitle(roleEstimates.get(role.key)!)"
              >
                {{ formatRoleEstimate(roleEstimates.get(role.key)!, locale) }}
              </span>
            </dt>
            <dd class="text-end font-medium wrap-anywhere">
              {{ user?.username ?? "-" }}
            </dd>
          </div>
        </dl>
      </UIPanel>
    </div>
    <EpisodeDialog
      v-model:open="isEditing"
      :project
      :episode="editing"
      @change="project = $event"
    />
    <ReleaseDialog
      v-model:open="isReleasing"
      :project
      :episode="releasing"
      :pending
      :release
    />
  </template>
  <EmptyState
    v-else-if="missing"
    icon="i-lucide-clapperboard"
    :text="$t('project.missing')"
  />
  <LoadingBlocks v-else :count="2" block="first:h-60 h-96" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const route = useRoute();
const id = route.params.id as string;
const auth = useAuth();
const servers = useServers();
const roleName = useRoleName();
const { t, te, locale } = useI18n();
const { tell, fail } = useNotice();

const project = shallowRef<ProjectDetail>();
const roleEstimates = shallowRef<Map<string, RoleDurationEstimate>>(new Map());
const missing = ref(false);
const etaSourceTitle = computed(() => {
  const source = project.value?.predictedRelease?.source;

  if (!source) {
    return undefined;
  }

  const key = `predictor.source.${source}`;

  return te(key) ? t("predictor.sourceTooltip", { source: t(key) }) : source;
});

function roleEstimateTitle(estimate: RoleDurationEstimate) {
  const key = `predictor.source.${estimate.source}`;

  return te(key) ? t("predictor.sourceTooltip", { source: t(key) }) : estimate.source;
}

async function loadRoleEstimates(target: ProjectDetail) {
  const roles = target.assignees.map(({ role }) => role.key);

  if (roles.length === 0) {
    roleEstimates.value = new Map();

    return;
  }

  try {
    const firstKey = roles[0]!;
    const firstRes = await auth.request(RoleDurationQuery, {
      id: target.id,
      role: firstKey,
    });
    const firstEst = firstRes.projects.nodes[0]?.estimatedRoleDuration;

    if (!firstEst) {
      roleEstimates.value = new Map();

      return;
    }

    const rest = await Promise.all(
      roles.slice(1).map(async (role) => {
        const res = await auth.request(RoleDurationQuery, { id: target.id, role });

        return [role, res.projects.nodes[0]?.estimatedRoleDuration] as const;
      }),
    );

    const next = new Map<string, RoleDurationEstimate>([[firstKey, firstEst]]);

    for (const [role, est] of rest) {
      if (est) {
        next.set(role, est);
      }
    }

    roleEstimates.value = next;
  } catch {
    roleEstimates.value = new Map();
  }
}

async function copySummary() {
  const current = project.value;

  if (!current) {
    return;
  }

  const item = single.value ?? open.value[0] ?? released.value.at(-1);

  if (!item) {
    return;
  }

  const heading = isSingle(current)
    ? current.title
    : `${current.title} - ${entryName(item)}`;
  const statuses = item.statuses
    .map(({ role, finished }) => (finished ? `~~${role.key}~~` : `**${role.key}**`))
    .join(" ");
  const text = statuses ? `${heading}: ${statuses}` : heading;

  try {
    await navigator.clipboard.writeText(text);
    tell(t("common.copied"));
  } catch (error) {
    fail(error);
  }
}
const open = computed(() => project.value?.progress.filter((e) => !e.finished) ?? []);
const released = computed(() => project.value?.progress.filter((e) => e.finished) ?? []);
// Without episodes there is only one thing to show, together with who does it
const single = computed(() =>
  project.value && isSingle(project.value) ? project.value.progress[0] : undefined,
);
const share = computed(() => {
  const items =
    single.value?.finished === false ? single.value.statuses : project.value?.progress;

  return {
    done: items?.filter(({ finished }) => finished).length ?? 0,
    total: items?.length ?? 0,
  };
});
const { unit, unitInText } = useUnit(() => project.value ?? { kind: "SERIES" });
/** The color of the poster, but never too dark or too bright to see it on the page */
const ring = computed(() => {
  const color = project.value?.poster.color;

  return typeof color === "number"
    ? `oklch(from ${hexColor(color)} clamp(0.5, l, 0.75) c h)`
    : undefined;
});
const partners = computed(
  () =>
    project.value?.collaboration?.servers.filter(
      ({ id: server }) => server !== project.value?.creator.id,
    ) ?? [],
);

async function load() {
  try {
    project.value = (await auth.request(ProjectQuery, { id })).projects.nodes[0];
    missing.value = !project.value;

    if (project.value) {
      void loadRoleEstimates(project.value);
    }
  } catch (error) {
    missing.value = !project.value;
    fail(error);
  }
}

const { pending, silent, mark, release } = useProgress(
  // Only used by buttons, which need a project to show up
  project as Ref<ProjectDetail>,
  (progress, updated) => {
    if (project.value) {
      project.value = { ...project.value, progress, updated };
    }
  },
);

// Where the schedule came from, and can come from again
const PROVIDERS = {
  PVD_ANILIST: "Anilist",
  PVD_TMDB: "TMDB",
  PVD_VNDB: "VNDB",
};
const provider = computed(
  () =>
    Object.entries(PROVIDERS).find(([kind]) =>
      project.value?.integrations.some((integration) => integration.kind === kind),
    )?.[1],
);

const canChange = computed(
  () =>
    project.value &&
    (servers.canRelease(project.value) ||
      project.value.assignees.some(({ role }) =>
        servers.canMark(project.value!, role.key),
      )),
);

const bulk = useBulk(project, silent, (progress, updated) => {
  if (project.value) {
    project.value = { ...project.value, progress, updated };
  }
});

function startBulk() {
  bulk.isActive.value = true;
  // There is nothing to choose from
  bulk.selected.value = single.value ? [single.value.number] : [];
}

function markOne({ number }: Episode, role: string, finished: boolean) {
  if (bulk.isActive.value) {
    bulk.mark([number], role, finished);
  } else {
    mark(number, role, finished);
  }
}

function releaseOne(episode: Episode) {
  if (bulk.isActive.value) {
    bulk.release([episode.number], !bulk.shown(episode).finished);
  } else if (episode.finished) {
    void release(episode, false);
  } else {
    ask(episode);
  }
}

const isEditing = ref(false);
const isStaffing = ref(false);
const editing = shallowRef<Episode>();
const isBusy = ref(false);
const isReleasing = ref(false);
const releasing = shallowRef<Episode>();

function ask(episode: Episode) {
  releasing.value = episode;
  isReleasing.value = true;
}

function edit(episode: Episode) {
  editing.value = episode;
  isEditing.value = true;
}

async function change(input: VariablesOf<typeof UpdateProjectMutation>["input"]) {
  isBusy.value = true;

  try {
    project.value = (
      await auth.request(UpdateProjectMutation, { id, input })
    ).updateProject;
    tell(t("common.saved"));
  } catch (error) {
    fail(error);
    // Show again what was there before
    triggerRef(project);
  } finally {
    isBusy.value = false;
  }
}

const status = computed({
  get: () => project.value?.status,
  set: (value) => void change({ status: value }),
});

async function remove() {
  await auth.request(DeleteProjectMutation, { id });
  await navigateTo("/dashboard");
}

onMounted(async () => {
  await load();

  // The next step after adding a project
  if ("staff" in route.query) {
    isStaffing.value = true;
    await navigateTo({ query: {} }, { replace: true });
  }
});
useHead({ title: () => project.value?.title });
</script>
