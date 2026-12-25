<template>
  <template v-if="project">
    <header class="flex gap-4">
      <img
        :src="imageUrl(project.poster.image.url)"
        alt=""
        class="h-36 w-26 shrink-0 rounded-md bg-muted object-cover"
      />
      <div class="flex min-w-0 flex-col gap-1">
        <h1 class="text-xl font-semibold wrap-break-word">{{ project.title }}</h1>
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
        <div v-if="servers.canChangeStatus(project)" class="mt-2 flex flex-wrap gap-2">
          <UISelect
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
            v-if="servers.canManage(project)"
            :project
            @change="project = $event"
          >
            <UIButton size="sm" variant="outline">{{ $t("common.edit") }}</UIButton>
          </ProjectEditDialog>
          <CollabDialog
            v-if="
              servers.canManage(project) &&
              servers.isAtLeast(project.creator.id, 'MANAGER')
            "
            :project
            :partners
            @change="load"
          >
            <UIButton size="sm" variant="outline">{{ $t("collab.header") }}</UIButton>
          </CollabDialog>
          <ConfirmDialog
            v-if="servers.isAtLeast(project.creator.id, 'MANAGER')"
            :title="$t('project.deleteTitle', { title: project.title })"
            :text="$t('project.deleteText')"
            :action="$t('project.delete')"
            :run="remove"
          >
            <UIButton size="sm" variant="ghost">{{ $t("common.remove") }}</UIButton>
          </ConfirmDialog>
        </div>
      </div>
    </header>

    <div
      class="grid gap-x-12 gap-y-8"
      :class="single ? 'max-w-2xl' : 'lg:grid-cols-[1fr_auto]'"
    >
      <section class="flex flex-col gap-2">
        <div class="flex min-h-9 flex-wrap items-center justify-end gap-2">
          <h2 class="me-auto font-semibold">
            {{ single ? $t("project.progress") : unit }}
          </h2>
          <label v-if="canChange" class="flex items-center gap-2 text-sm">
            <input v-model="silent" type="checkbox" class="size-4 accent-primary" />
            {{ $t("progress.silent") }}
          </label>
          <template v-if="servers.canManage(project)">
            <UIButton
              v-if="provider"
              size="sm"
              variant="ghost"
              :disabled="isBusy"
              @click="change({ syncMetadata: true })"
            >
              {{ $t("episode.sync", { source: provider }) }}
            </UIButton>
            <AddEpisodesDialog :project @change="project = $event">
              <UIButton size="sm" :variant="single ? 'ghost' : 'outline'">
                {{ $t("episode.add", { unit: unitInText }) }}
              </UIButton>
            </AddEpisodesDialog>
            <StaffDialog
              v-if="single"
              v-model:open="isStaffing"
              :project
              @change="project = $event"
            >
              <UIButton size="sm" variant="outline">{{ $t("staff.edit") }}</UIButton>
            </StaffDialog>
          </template>
        </div>
        <SingleProgress
          v-if="single"
          :project
          :episode="single"
          :pending
          @mark="(role, done) => mark(single!.number, role, done)"
          @release="single.finished ? release(single, false) : ask(single)"
          @edit="edit(single)"
        />
        <template v-else>
          <p v-if="open.length === 0" class="text-sm text-muted-foreground">
            {{
              $t(project.progress.length ? "project.allReleased" : "project.noEpisodes")
            }}
          </p>
          <EpisodeRow
            v-for="episode in open"
            :key="episode.number"
            :project
            :episode
            :pending
            @mark="(role, done) => mark(episode.number, role, done)"
            @release="ask(episode)"
            @edit="edit(episode)"
          />
          <details v-if="open.length < project.progress.length">
            <summary class="cursor-pointer py-2 text-sm">
              {{ $t("project.released", { n: project.progress.length - open.length }) }}
            </summary>
            <EpisodeRow
              v-for="episode in released"
              :key="episode.number"
              :project
              :episode
              :pending
              @mark="(role, done) => mark(episode.number, role, done)"
              @release="release(episode, false)"
              @edit="edit(episode)"
            />
          </details>
        </template>
      </section>

      <section v-if="!single" class="flex flex-col gap-2">
        <div class="flex min-h-9 items-center justify-between gap-2">
          <h2 class="font-semibold">{{ $t("project.staff") }}</h2>
          <StaffDialog
            v-if="servers.canManage(project)"
            v-model:open="isStaffing"
            :project
            @change="project = $event"
          >
            <UIButton size="sm" variant="outline" :aria-label="$t('staff.edit')">
              {{ $t("common.edit") }}
            </UIButton>
          </StaffDialog>
        </div>
        <dl class="grid max-w-96 grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          <template v-for="{ role, user } in project.assignees" :key="role.key">
            <dt class="text-muted-foreground">{{ roleName(role) }}</dt>
            <dd class="wrap-anywhere">{{ user?.username ?? "-" }}</dd>
          </template>
        </dl>
      </section>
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
  <p v-else-if="missing" class="py-16 text-center text-sm">{{ $t("project.missing") }}</p>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const route = useRoute();
const id = route.params.id as string;
const auth = useAuth();
const servers = useServers();
const roleName = useRoleName();
const { t } = useI18n();
const { tell, fail } = useNotice();

const project = shallowRef<ProjectDetail>();
const missing = ref(false);
const open = computed(() => project.value?.progress.filter((e) => !e.finished) ?? []);
const released = computed(() => project.value?.progress.filter((e) => e.finished) ?? []);
// Without episodes there is only one thing to show, together with who does it
const single = computed(() =>
  project.value && isSingle(project.value) ? project.value.progress[0] : undefined,
);
const { unit, unitInText } = useUnit(() => project.value ?? { kind: "SERIES" });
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
