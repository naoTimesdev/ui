<template>
  <UIPanel>
    <div
      v-if="created"
      role="status"
      class="flex flex-col items-center gap-4 py-8 text-center"
    >
      <span class="rounded-full bg-primary/10 p-3 text-primary">
        <Icon name="i-lucide-check" class="block size-6" />
      </span>
      <p class="font-semibold wrap-anywhere">
        {{ $t("project.added", { title: media.title, server: server.name }) }}
      </p>
      <div class="flex flex-wrap justify-center gap-2">
        <UIButton icon="plus" variant="outline" @click="$emit('again')">
          {{ $t("project.addAnother") }}
        </UIButton>
        <UIButton :as="NuxtLink" :to="`/dashboard/projects/${created}`">
          {{ $t("project.open") }}
        </UIButton>
      </div>
    </div>

    <form v-else class="flex flex-col gap-5" @submit.prevent="create.submit">
      <UIButton
        icon="arrow-left"
        size="sm"
        variant="ghost"
        class="-mb-2 self-start lg:hidden"
        @click="$emit('back')"
      >
        {{ $t("common.back") }}
      </UIButton>
      <div class="flex gap-3">
        <img
          v-if="media.image && !media.nsfw"
          :src="media.image"
          alt=""
          referrerpolicy="no-referrer"
          class="h-28 w-20 shrink-0 rounded-md bg-muted object-cover"
        />
        <div class="flex min-w-0 flex-col gap-1">
          <h2
            ref="heading"
            tabindex="-1"
            class="scroll-mt-32 font-semibold wrap-anywhere outline-hidden"
          >
            {{ media.title }}
          </h2>
          <p
            v-for="title in otherTitles(media)"
            :key="title"
            class="text-xs wrap-anywhere text-muted-foreground"
          >
            {{ title }}
          </p>
          <a
            :href="page.url"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 self-start py-1 text-xs font-medium underline underline-offset-4"
          >
            {{ page.name }}
            <Icon name="i-lucide-external-link" class="size-3.5" />
          </a>
        </div>
      </div>
      <p v-if="known" class="rounded-md bg-muted px-3 py-2 text-sm">
        {{ $t("project.known", { server: server.name }) }}
        <NuxtLink
          :to="`/dashboard/projects/${known}`"
          class="font-semibold underline underline-offset-4"
        >
          {{ $t("project.open") }}
        </NuxtLink>
      </p>

      <div v-if="isMovie && partCount > 1" class="flex flex-col items-start gap-1.5">
        <p class="text-sm font-medium">{{ $t("project.howToRelease") }}</p>
        <FilterButtons
          v-model="releaseMode"
          :label="$t('project.howToRelease')"
          :options="[
            { value: 'WHOLE', text: $t('project.asOne') },
            { value: 'PARTS', text: $t('project.inParts', { n: partCount }) },
          ]"
        />
      </div>
      <div class="grid items-end gap-3 sm:grid-cols-2">
        <UIField
          v-model="count"
          :label="$t('episode.count', { unit: unitInText })"
          type="number"
          min="1"
          max="2000"
          required
        />
        <UIField
          v-model="date"
          :label="
            $t(
              usesAiringWording(media.format)
                ? 'project.startDate'
                : 'project.releaseDate',
            )
          "
          type="date"
          :required="needsDate"
        />
        <PartNames
          v-if="hasNameFields"
          v-model="names"
          class="sm:col-span-2"
          :count="Number(count)"
          :unit
          :titles="media.synonyms"
        />
        <UIField
          v-else-if="hasPartNames"
          v-model="partPrefix"
          class="sm:col-span-2"
          :label="$t('episode.titlePrefix')"
          :hint="partPreview"
          maxlength="100"
        />
      </div>

      <section class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm font-medium">{{ $t("project.staff") }}</h3>
          <UIButton icon="copy" size="sm" variant="ghost" @click="isCopying = true">
            {{ $t("staff.copy") }}
          </UIButton>
        </div>
        <LoadingBlocks v-if="isLoading" class="gap-1" :count="7" block="h-10" />
        <ul v-else class="divide-y overflow-hidden rounded-md border empty:hidden">
          <li v-for="row in rows" :key="row.role.key">
            <button
              type="button"
              class="flex min-h-10 w-full items-center gap-3 px-3 py-1.5 text-start text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden"
              @click="choosing = row"
            >
              <span
                class="min-w-11 shrink-0 rounded-sm border px-1.5 py-0.5 text-center text-xs font-semibold"
                :class="roleColor(row.role.key)"
                >{{ row.role.key }}</span
              >
              <span class="min-w-0 grow basis-0 wrap-anywhere">{{
                roleName(row.role)
              }}</span>
              <span
                class="max-w-[45%] truncate"
                :class="row.person ? 'font-medium' : 'text-muted-foreground'"
                >{{ row.person?.username ?? $t("staff.nobody") }}</span
              >
            </button>
          </li>
        </ul>
      </section>

      <label v-if="hasDiscord" class="flex items-center gap-2 text-sm">
        <input v-model="wantsRole" type="checkbox" class="size-4 accent-primary" />
        {{ $t("project.createRole") }}
      </label>
      <FormError :text="create.error.value" />
      <UIButton
        type="submit"
        :icon="create.pending.value ? undefined : 'plus'"
        :disabled="create.pending.value || isLoading"
      >
        <Icon
          v-if="create.pending.value"
          name="i-lucide-loader-circle"
          class="size-4 shrink-0 motion-safe:animate-spin"
        />
        <span class="truncate">{{ $t("project.addTo", { server: server.name }) }}</span>
      </UIButton>
    </form>

    <UIDialog
      :open="Boolean(choosing) || isCopying"
      :title="
        choosing
          ? $t('staff.person', { name: roleName(choosing.role) })
          : $t('staff.copy')
      "
      @update:open="closeDialog"
    >
      <PersonSearch
        v-if="choosing"
        :server-id="server.id"
        :people
        :current="choosing.person?.id"
        @choose="choose"
      />
      <ProjectCopy v-else :server-id="server.id" @choose="copy" />
    </UIDialog>
  </UIPanel>
</template>

<script setup lang="ts">
import { NuxtLink } from "#components";

interface Row {
  role: Project["assignees"][number]["role"];
  person?: Person;
}

/** What was found, to add it to a server. Needs a `key`, nothing here follows another one */
const { media, server } = defineProps<{
  media: FoundMedia;
  server: UserServer;
  /** The ID of the project, if the server has it already */
  known?: string;
}>();
const emit = defineEmits<{ created: []; again: []; back: [] }>();

const { t, locale } = useI18n();
const auth = useAuth();
const roleName = useRoleName();
const { fail } = useNotice();
const { unit, unitInText } = useUnit(() => ({ kind: media.format }));

const page = sourcePage(media);
const heading = useTemplateRef("heading");
const created = ref<string>();
const knownDate = firstDay(media.releaseDate);
// Only a series is sure to have more than one, so then someone has to say how many
const count = ref(String(media.totalCount ?? (media.format === "SERIES" ? "" : 1)));
const date = ref(knownDate);
// The API needs one for everything from Anilist
const needsDate = media.source === "ANILIST" || Boolean(knownDate);

const hasDiscord = computed(() =>
  server.integrations.some(({ kind }) => kind === "DISCORD_GUILD"),
);
const wantsRole = ref(true);

// Some movies are a few stories in one, and a group can work on each of them on its own
const isMovie = media.format === "MOVIES";
const partCount = media.totalCount ?? 1;
const releaseMode = computed({
  get: () => (Number(count.value) > 1 ? "PARTS" : "WHOLE"),
  set: (mode) => {
    count.value = String(mode === "PARTS" ? partCount : 1);
  },
});
const names = ref<string[]>([]);
// The list of projects also shows at most 20 parts
const hasNameFields = computed(() => {
  const total = Number(count.value);

  return isMovie && Number.isInteger(total) && total > 1 && total <= 20;
});

const partPrefix = ref("");
const hasPartNames = computed(
  () => !["SERIES", "MANGA"].includes(media.format) && Number(count.value) > 1,
);
const partPreview = computed(() => {
  const preview = partNames(partPrefix.value, Number(count.value));

  return preview.length > 3
    ? `${preview.slice(0, 3).join(", ")}, …`
    : preview.join(", ") || undefined;
});

const rows = ref<Row[]>([]);
const people = shallowRef<Person[]>([]);
const isLoading = ref(true);
const choosing = ref<Row>();
const isCopying = ref(false);

const roleColor = (key: string) =>
  RoleColorPalette[key as keyof typeof RoleColorPalette] ?? RoleColorFallback;

function closeDialog() {
  choosing.value = undefined;
  isCopying.value = false;
}

function choose(person?: Person) {
  if (choosing.value) {
    choosing.value.person = person;
  }

  // Someone new can get another role too
  if (person && !people.value.some(({ id }) => id === person.id)) {
    people.value = [...people.value, person];
  }

  closeDialog();
}

/** Who has a role there gets it here too, also roles that only that project has */
function copy(other: Project) {
  for (const { role, user } of other.assignees) {
    const row = rows.value.find(({ role: { key } }) => key === role.key);

    if (user && row) {
      row.person = user;
    } else if (user) {
      rows.value.push({ role, person: user });
    }
  }

  closeDialog();
}

const create = useSubmit(async () => {
  const total = Number(count.value);
  const { createProject } = await auth.request(CreateProjectMutation, {
    server: server.id,
    input: {
      locale: locale.value,
      metadata: {
        id: media.id,
        kind: media.source,
        ...(total !== media.totalCount && { totalCount: total }),
        ...(date.value &&
          date.value !== knownDate && {
            startDate: new Date(date.value).toISOString(),
          }),
      },
      // Without any, it gets the ones that this kind of project starts with
      ...(rows.value.length > 0 && {
        roles: rows.value.map(({ role }) => ({
          key: role.key,
          name: role.name,
          translations: role.translations.map((item) => ({
            locale: item.locale,
            name: item.name,
          })),
        })),
      }),
      assignees: rows.value.flatMap(({ role, person }) =>
        person ? [{ role: role.key, id: person.id }] : [],
      ),
      createDiscordRole: hasDiscord.value && wantsRole.value,
    },
  });
  const chosen = hasNameFields.value ? names.value : partNames(partPrefix.value, total);
  const titles = hasPartNames.value
    ? chosen
        .slice(0, total)
        .map((title, index) => ({ number: index + 1, title: title?.trim() }))
        .filter(({ title }) => title)
    : [];

  // The project exists from here on, so problems with the rest are only reported
  if (titles.length > 0) {
    await auth
      .request(UpdateProjectMutation, {
        id: createProject.id,
        input: { progress: titles },
      })
      .catch(fail);
  }

  if (
    hasDiscord.value &&
    wantsRole.value &&
    !createProject.integrations.some(({ kind }) => kind === "DISCORD_ROLE")
  ) {
    fail(new Error(t("project.roleFailed")));
  }

  created.value = createProject.id;
  emit("created");
});

onMounted(async () => {
  heading.value?.focus();

  try {
    const { search, servers } = await auth.request(NewStaffQuery, {
      server: server.id,
      locale: locale.value,
    });
    const kind = roleKind(media.format);

    rows.value = (
      search.defaultRoles.find((item) => item.kind === kind)?.roles ?? []
    ).map((role) => ({ role }));
    people.value = servers.nodes[0]?.people ?? [];
  } catch (error) {
    fail(error);
  } finally {
    isLoading.value = false;
  }
});
</script>
