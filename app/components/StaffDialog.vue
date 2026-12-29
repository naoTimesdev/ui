<template>
  <UIDialog v-model:open="open" :title>
    <template #trigger><slot /></template>

    <!-- Who does a role -->
    <template v-if="choosing">
      <PersonSearch
        :server-id="project.creator.id"
        :people
        :current="choosing.person"
        @choose="choose"
      />
      <UIButton icon="arrow-left" variant="outline" class="self-start" @click="back">
        {{ $t("common.back") }}
      </UIButton>
    </template>

    <!-- Another project with the same staff -->
    <template v-else-if="isCopying">
      <SearchInput
        v-model="search"
        class="max-w-none"
        :label="$t('project.search')"
        :loading="isSearching"
      />
      <ul
        class="max-h-80 divide-y overflow-y-auto rounded-md border text-sm empty:hidden"
      >
        <li v-for="other in others" :key="other.id">
          <button
            type="button"
            class="flex w-full flex-col gap-0.5 p-2 text-start transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden"
            @click="copy(other)"
          >
            <span class="font-semibold wrap-anywhere">{{ other.title }}</span>
            <span class="text-xs wrap-anywhere text-muted-foreground">
              {{ staffOf(other) || $t("staff.copyEmpty") }}
            </span>
          </button>
        </li>
      </ul>
      <p v-if="others?.length === 0" class="text-sm">{{ $t("project.nothingFound") }}</p>
      <UIButton icon="arrow-left" variant="outline" class="self-start" @click="back">
        {{ $t("common.back") }}
      </UIButton>
    </template>

    <!-- A new role, or the names of one -->
    <form v-else-if="draft" class="flex flex-col gap-4" @submit.prevent="keepRole.submit">
      <UIField
        v-model="draft.label"
        :label="$t('person.name')"
        :placeholder="defaultRoleName(draft.key)"
        :required="!defaultRoleName(draft.key)"
        maxlength="64"
      />
      <UIField
        v-if="!editing"
        v-model="draft.key"
        :label="$t('staff.key')"
        :hint="$t('staff.keyHint')"
        pattern="[A-Za-z0-9]+"
        maxlength="8"
        required
      />
      <fieldset class="flex min-w-0 flex-col gap-2">
        <legend class="mb-2 text-sm font-medium">{{ $t("staff.translations") }}</legend>
        <div
          v-for="(entry, index) in draft.translations"
          :key="index"
          class="flex items-center gap-2"
        >
          <UISelect
            v-model="entry.locale"
            class="min-w-0 grow basis-0"
            :aria-label="$t('common.language')"
          >
            <option
              v-for="item in languagesFor(entry)"
              :key="item.code"
              :value="item.code"
            >
              {{ item.name }}
            </option>
          </UISelect>
          <UIInput
            v-model="entry.name"
            class="w-auto min-w-0 grow-[1.5] basis-0"
            maxlength="64"
            :placeholder="$t('staff.translationName')"
            :aria-label="$t('staff.translationName')"
          />
          <UIButton
            size="icon"
            variant="ghost"
            :aria-label="$t('staff.removeTranslation')"
            @click="draft.translations.splice(index, 1)"
          >
            <Icon name="i-lucide-x" class="size-4" />
          </UIButton>
        </div>
        <UIButton
          v-if="nextLanguage"
          icon="plus"
          size="sm"
          variant="ghost"
          class="self-start"
          @click="draft.translations.push({ locale: nextLanguage, name: '' })"
        >
          {{ $t("staff.addTranslation") }}
        </UIButton>
      </fieldset>
      <FormError :text="keepRole.error.value" />
      <div class="flex justify-between gap-2">
        <UIButton icon="arrow-left" variant="outline" @click="back">
          {{ $t("common.back") }}
        </UIButton>
        <UIButton type="submit">
          {{ $t(editing ? "staff.done" : "common.add") }}
        </UIButton>
      </div>
    </form>

    <form v-else class="flex flex-col gap-4" @submit.prevent="save.submit">
      <ul v-if="rows.length" class="divide-y rounded-md border">
        <li
          v-for="(row, index) in rows"
          :key="row.key"
          class="flex items-center gap-2 py-2 ps-2 pe-1 transition-opacity"
          :class="{ 'opacity-50': dragging === index }"
          draggable="true"
          @dragstart="startDrag($event, index)"
          @dragover.prevent="onDragOver(index)"
          @dragend="dragging = undefined"
        >
          <Icon
            name="i-lucide-grip-vertical"
            class="hidden size-4 shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing sm:block"
          />
          <span class="min-w-0 grow-[1.2] basis-0 text-sm sm:grow">
            <span class="block font-medium wrap-anywhere">{{ nameOf(row) }}</span>
            <span class="block text-xs text-muted-foreground">{{ row.key }}</span>
          </span>
          <UIButton
            :id="`${id}-${row.key}`"
            size="sm"
            variant="outline"
            class="min-w-0 shrink grow basis-0 justify-start"
            :class="{ 'border-dashed text-muted-foreground': !row.person }"
            :aria-label="`${$t('staff.person', { name: nameOf(row) })}: ${personName(row)}`"
            @click="choosing = row"
          >
            <Icon
              :name="row.person ? 'i-lucide-user' : 'i-lucide-user-plus'"
              class="hidden size-4 shrink-0 sm:block"
            />
            <span class="truncate">{{ personName(row) }}</span>
          </UIButton>
          <UIDropdownMenu>
            <UIDropdownMenuTrigger as-child>
              <UIButton
                size="icon"
                variant="ghost"
                class="size-9"
                :aria-label="$t('staff.options', { name: nameOf(row) })"
              >
                <Icon name="i-lucide-ellipsis-vertical" class="size-4" />
              </UIButton>
            </UIDropdownMenuTrigger>
            <UIDropdownMenuContent align="end">
              <UIDropdownMenuItem @select="edit(row)">
                <Icon name="i-lucide-pencil" class="size-4" />
                {{ $t("staff.rename") }}
              </UIDropdownMenuItem>
              <UIDropdownMenuItem
                :disabled="index === 0"
                @select="move(index, index - 1)"
              >
                <Icon name="i-lucide-arrow-up" class="size-4" />
                {{ $t("staff.moveUp") }}
              </UIDropdownMenuItem>
              <UIDropdownMenuItem
                :disabled="index === rows.length - 1"
                @select="move(index, index + 1)"
              >
                <Icon name="i-lucide-arrow-down" class="size-4" />
                {{ $t("staff.moveDown") }}
              </UIDropdownMenuItem>
              <UIDropdownMenuSeparator />
              <UIDropdownMenuItem @select="rows = rows.filter((other) => other !== row)">
                <Icon name="i-lucide-trash-2" class="size-4" />
                {{ $t("staff.removeRole") }}
              </UIDropdownMenuItem>
            </UIDropdownMenuContent>
          </UIDropdownMenu>
        </li>
      </ul>
      <div class="flex flex-wrap gap-2">
        <UIButton icon="plus" size="sm" variant="ghost" @click="edit()">
          {{ $t("staff.addRole") }}
        </UIButton>
        <UIButton icon="copy" size="sm" variant="ghost" @click="startCopy">
          {{ $t("staff.copy") }}
        </UIButton>
      </div>
      <FormError :text="save.error.value" />
      <DialogActions :pending="save.pending.value" @cancel="open = false" />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
interface TranslationRow {
  locale: string;
  name: string;
}

interface Row {
  key: string;
  /** The name without its translations, if empty it goes back to what it was called at first */
  label: string;
  /** The stored name before editing, kept when only the order changes */
  originalName: string;
  /** The ID of who does it, empty for nobody */
  person: string;
  /** Custom per-locale names for this role */
  translations: TranslationRow[];
}

const { project } = defineProps<{ project: ProjectDetail }>();
const emit = defineEmits<{ change: [project: ProjectDetail] }>();

const { t, locale, locales } = useI18n();
const auth = useAuth();
const roleName = useRoleName();
const { fail } = useNotice();
const id = useId();

const open = defineModel<boolean>("open", { default: false });
const rows = ref<Row[]>([]);
const people = shallowRef<Person[]>([]);
const dragging = ref<number>();
// One thing at a time: the list, who does a role, or the names of a role
const choosing = ref<Row>();
const editing = ref<Row>();
const draft = ref<Row>();
const isCopying = ref(false);
const search = ref("");
const others = shallowRef<Project[]>();
const isSearching = ref(false);
let latest = 0;

const nameOf = ({ key, label, translations }: Row) =>
  roleName({
    key,
    name: label.trim() || (defaultRoleName(key) ?? key),
    translations: normalizeTranslations(translations),
  });
const personName = ({ person }: Row) =>
  people.value.find((other) => other.id === person)?.username ?? t("staff.nobody");

const title = computed(() => {
  if (choosing.value) {
    return t("staff.person", { name: nameOf(choosing.value) });
  }

  if (editing.value) {
    return t("staff.roleName", { key: editing.value.key });
  }

  if (isCopying.value) {
    return t("staff.copy");
  }

  return t(draft.value ? "staff.addRole" : "project.staff");
});

const isUsed = (code: string) =>
  draft.value?.translations.some((entry) => entry.locale === code);

/** What Showtimes is translated to, once each. Another one that was saved before stays */
function languagesFor(entry: TranslationRow) {
  const free = locales.value.filter(({ code }) => code === entry.locale || !isUsed(code));

  return free.some(({ code }) => code === entry.locale)
    ? free
    : [...free, { code: entry.locale, name: entry.locale }];
}

const nextLanguage = computed(() =>
  [locale.value, ...locales.value.map(({ code }) => code)].find((code) => !isUsed(code)),
);

const copyTranslations = (items: readonly TranslationRow[]) =>
  items.map((item) => ({ locale: item.locale, name: item.name }));

const normalizeTranslations = (items: TranslationRow[]) =>
  items
    .map((item) => ({ locale: item.locale.trim(), name: item.name.trim() }))
    .filter((item) => item.locale && item.name)
    .toSorted((a, b) => a.locale.localeCompare(b.locale));

const current = (): Row[] =>
  project.assignees.map(({ role, user }) => ({
    key: role.key,
    label: roleName({ key: role.key, name: role.name }),
    originalName: role.name,
    person: user?.id ?? "",
    translations: copyTranslations(role.translations),
  }));

/** Back to the list, to where someone was in it */
async function back() {
  const key = (choosing.value ?? editing.value ?? draft.value)?.key;

  choosing.value = editing.value = draft.value = undefined;
  isCopying.value = false;
  await nextTick();
  document.getElementById(`${id}-${key}`)?.focus();
}

function choose(person?: Person) {
  if (choosing.value) {
    know(person ? [person] : []);
    choosing.value.person = person?.id ?? "";
    back();
  }
}

function startCopy() {
  search.value = "";
  others.value = undefined;
  isCopying.value = true;
  void find();
}

async function find() {
  const request = ++latest;

  isSearching.value = true;

  try {
    const { projects } = await auth.request(ProjectsQuery, {
      serverIds: [project.creator.id],
      search: search.value.trim() || null,
    });

    // Typing on makes older answers useless
    if (request === latest) {
      others.value = projects.nodes.filter((other) => other.id !== project.id);
    }
  } catch (error) {
    if (request === latest) {
      fail(error);
    }
  } finally {
    if (request === latest) {
      isSearching.value = false;
    }
  }
}

const staffOf = ({ assignees }: Project) =>
  assignees
    .flatMap(({ role, user }) => (user ? [`${role.key}: ${user.username}`] : []))
    .join(", ");

/** Who has a role there gets it here too, everything else stays. Saving is still up to the user */
function copy(other: Project) {
  for (const { role, user } of other.assignees) {
    if (!user) {
      continue;
    }

    const row = rows.value.find(({ key }) => key === role.key);

    know([user]);

    if (row) {
      row.person = user.id;
    } else {
      rows.value.push({
        key: role.key,
        label: role.name,
        originalName: role.name,
        person: user.id,
        translations: copyTranslations(role.translations),
      });
    }
  }

  void back();
}

/** Nothing changes in the list before it is confirmed */
function edit(row?: Row) {
  keepRole.error.value = undefined;
  editing.value = row;
  draft.value = row
    ? { ...row, translations: copyTranslations(row.translations) }
    : { key: "", label: "", originalName: "", person: "", translations: [] };
}

const keepRole = useSubmit(async () => {
  if (!draft.value) {
    return;
  }

  if (editing.value) {
    Object.assign(editing.value, draft.value);
  } else {
    const key = draft.value.key.toUpperCase();
    const label = draft.value.label.trim();

    if (rows.value.some((row) => row.key === key)) {
      throw new Error(t("errors.3007"));
    }

    draft.value = { ...draft.value, key, label, originalName: label };
    rows.value.push(draft.value);
  }

  await back();
});

function move(from: number, to: number) {
  const [item] = rows.value.splice(from, 1);

  if (item) {
    rows.value.splice(to, 0, item);
  }
}

function startDrag(event: DragEvent, index: number) {
  dragging.value = index;
  event.dataTransfer?.setData("text/plain", String(index));

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
  }
}

function onDragOver(index: number) {
  if (dragging.value === undefined || dragging.value === index) {
    return;
  }

  move(dragging.value, index);
  dragging.value = index;
}

function know(found: Person[]) {
  const all = new Map([...people.value, ...found].map((person) => [person.id, person]));

  people.value = [...all.values()].toSorted((a, b) =>
    a.username.localeCompare(b.username),
  );
}

const save = useSubmit(async () => {
  const original = current();
  const before = new Map(original.map((row, index) => [row.key, { ...row, index }]));
  const after = new Set(rows.value.map((row) => row.key));
  const roles = [
    ...original
      .filter(({ key }) => !after.has(key))
      .map(({ key, originalName }) => ({
        action: "REMOVE" as const,
        role: { key, name: originalName },
      })),
    ...rows.value.flatMap(({ key, label, originalName, translations }, index) => {
      const prev = before.get(key);
      const renamed = label.trim() !== prev?.label;
      const reordered = prev !== undefined && index !== prev.index;
      const nextTranslations = normalizeTranslations(translations);
      const prevTranslations = prev ? normalizeTranslations(prev.translations) : [];
      const translationsChanged =
        JSON.stringify(nextTranslations) !== JSON.stringify(prevTranslations);

      if (prev && !renamed && !reordered && !translationsChanged) {
        return [];
      }

      const name = renamed ? label.trim() || (defaultRoleName(key) ?? key) : originalName;

      return [
        {
          action: prev ? ("UPDATE" as const) : ("ADD" as const),
          role: {
            key,
            name,
            order: index,
            ...((translationsChanged || (!prev && nextTranslations.length > 0)) && {
              translations: nextTranslations,
            }),
          },
        },
      ];
    }),
  ];
  const assignees = rows.value
    .filter(({ key, person }) => person !== (before.get(key)?.person ?? ""))
    .map(({ key, person }) => ({ role: key, id: person || null }));

  if (roles.length || assignees.length) {
    const { updateProject } = await auth.request(UpdateProjectMutation, {
      id: project.id,
      input: { roles, assignees },
    });

    emit("change", updateProject);
  }

  open.value = false;
});

// `autofocus` only works once per page
watch(
  [choosing, draft, isCopying],
  () => {
    if (choosing.value || draft.value || isCopying.value) {
      document.querySelector<HTMLElement>("[role=dialog] input")?.focus();
    }
  },
  { flush: "post" },
);
watchDebounced(search, () => isCopying.value && find(), { debounce: 250 });
watch(open, async (isOpen) => {
  if (!isOpen) {
    return;
  }

  save.error.value = undefined;
  isCopying.value = false;
  dragging.value = choosing.value = editing.value = draft.value = undefined;
  rows.value = current();
  know(project.assignees.flatMap(({ user }) => (user ? [user] : [])));

  try {
    const { servers } = await auth.request(PeopleQuery, { id: project.creator.id });

    know(servers.nodes[0]?.people ?? []);
  } catch (error) {
    fail(error);
  }
});
</script>
