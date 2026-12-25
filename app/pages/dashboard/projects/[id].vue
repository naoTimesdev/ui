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
          {{ project.creator.name }} ·
          {{
            $t("project.releasedCount", {
              n: project.progress.length - open.length,
              count: project.progress.length,
            })
          }}
          <template v-if="project.status !== 'ACTIVE'">
            · {{ $t(`project.statuses.${project.status}`) }}
          </template>
        </p>
        <p v-if="partners.length" class="text-sm text-muted-foreground">
          {{ $t("embed.card.collabWith", [partners.join(", ")]) }}
        </p>
      </div>
    </header>

    <div class="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_auto]">
      <section class="flex flex-col gap-2">
        <h2 class="font-semibold">{{ $t("project.episodes") }}</h2>
        <p v-if="open.length === 0" class="text-sm text-muted-foreground">
          {{ $t(project.progress.length ? "project.allReleased" : "project.noEpisodes") }}
        </p>
        <EpisodeRow
          v-for="episode in open"
          :key="episode.number"
          :project
          :episode
          :pending
          @mark="(role, done) => mark(episode.number, role, done)"
          @release="release(episode.number, true)"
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
            @release="release(episode.number, false)"
          />
        </details>
      </section>

      <section class="flex flex-col gap-2">
        <h2 class="font-semibold">{{ $t("project.staff") }}</h2>
        <dl class="grid max-w-96 grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          <template v-for="{ role, user } in project.assignees" :key="role.key">
            <dt class="text-muted-foreground">{{ roleName(role) }}</dt>
            <dd class="wrap-anywhere">{{ user?.username ?? "-" }}</dd>
          </template>
        </dl>
      </section>
    </div>
  </template>
  <p v-else-if="missing" class="py-16 text-center text-sm">{{ $t("project.missing") }}</p>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const id = useRoute().params.id as string;
const auth = useAuth();
const roleName = useRoleName();
const { fail } = useNotice();

const project = shallowRef<ProjectDetail>();
const missing = ref(false);
const open = computed(() => project.value?.progress.filter((e) => !e.finished) ?? []);
const released = computed(() => project.value?.progress.filter((e) => e.finished) ?? []);
const partners = computed(
  () =>
    project.value?.collaboration?.servers
      .filter((server) => server.id !== project.value?.creator.id)
      .map((server) => server.name) ?? [],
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

const { pending, mark, release } = useProgress(
  // Only used by buttons, which need a project to show up
  project as Ref<ProjectDetail>,
  (progress, updated) => {
    if (project.value) {
      project.value = { ...project.value, progress, updated };
    }
  },
);

onMounted(load);
useHead({ title: () => project.value?.title });
</script>
