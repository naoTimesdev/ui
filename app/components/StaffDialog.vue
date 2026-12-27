<template>
  <UIDialog v-model:open="open" :title="$t('project.staff')">
    <template #trigger><slot /></template>
    <form :id="formId" class="flex flex-col gap-2" @submit.prevent="save.submit">
      <div
        v-for="(row, index) in rows"
        :key="row.key"
        class="flex flex-col gap-1.5 rounded-md transition-opacity"
        :class="{ 'opacity-50': dragging === index }"
        draggable="true"
        @dragstart="startDrag($event, index)"
        @dragover.prevent="onDragOver(index)"
        @dragend="dragging = undefined"
      >
        <div class="flex items-center gap-1.5">
          <div class="flex shrink-0 items-center text-muted-foreground">
            <Icon
              name="i-lucide-grip-vertical"
              class="size-4 cursor-grab active:cursor-grabbing"
            />
            <div class="flex flex-col">
              <button
                type="button"
                class="rounded p-0.5 hover:bg-accent hover:text-foreground disabled:opacity-30"
                :disabled="index === 0"
                :aria-label="$t('staff.moveUp', { name: row.label || row.key })"
                @click="move(index, index - 1)"
              >
                <Icon name="i-lucide-chevron-up" class="size-3" />
              </button>
              <button
                type="button"
                class="rounded p-0.5 hover:bg-accent hover:text-foreground disabled:opacity-30"
                :disabled="index === rows.length - 1"
                :aria-label="$t('staff.moveDown', { name: row.label || row.key })"
                @click="move(index, index + 1)"
              >
                <Icon name="i-lucide-chevron-down" class="size-3" />
              </button>
            </div>
          </div>
          <UIInput
            v-model="row.label"
            class="w-2/5 shrink-0"
            maxlength="64"
            :required="!defaultRoleName(row.key)"
            :placeholder="row.key"
            :title="row.key"
            :aria-label="$t('staff.roleName', { key: row.key })"
          />
          <div class="relative flex w-full min-w-0 items-center">
            <UISelect
              v-model="row.person"
              class="w-full min-w-0"
              :aria-busy="loadingPeople"
              :aria-label="$t('staff.person', { name: row.label || row.key })"
            >
              <option value="">-</option>
              <option v-for="person in people" :key="person.id" :value="person.id">
                {{ person.username }}
              </option>
            </UISelect>
            <Icon
              v-if="loadingPeople"
              name="i-lucide-loader-circle"
              class="pointer-events-none absolute inset-e-9 size-4 text-muted-foreground motion-safe:animate-spin"
            />
          </div>
          <UIButton
            size="icon"
            variant="ghost"
            :class="{ 'text-primary': expanded.has(row.key) || row.translations.length }"
            :aria-expanded="expanded.has(row.key)"
            :aria-label="$t('staff.translations', { name: row.label || row.key })"
            :title="$t('staff.translations', { name: row.label || row.key })"
            @click="toggleTranslations(row.key)"
          >
            <Icon name="i-lucide-languages" class="size-4" />
          </UIButton>
          <UIButton
            size="icon"
            variant="ghost"
            :aria-label="$t('staff.removeRole', { name: row.label || row.key })"
            @click="rows = rows.filter((other) => other !== row)"
          >
            <Icon name="i-lucide-x" class="size-4" />
          </UIButton>
        </div>

        <div
          v-if="expanded.has(row.key)"
          class="ms-8 flex flex-col gap-1.5 border-s ps-3 pb-1"
        >
          <div
            v-for="(entry, trIndex) in row.translations"
            :key="trIndex"
            class="flex items-center gap-1.5"
          >
            <UIInput
              v-model="entry.locale"
              class="w-24 shrink-0 font-mono text-xs"
              maxlength="32"
              placeholder="id"
              :aria-label="$t('staff.translationLocale')"
            />
            <UIInput
              v-model="entry.name"
              class="w-full min-w-0"
              maxlength="64"
              :placeholder="$t('staff.translationName')"
              :aria-label="$t('staff.translationName')"
            />
            <UIButton
              size="icon"
              variant="ghost"
              :aria-label="$t('staff.removeTranslation')"
              @click="row.translations.splice(trIndex, 1)"
            >
              <Icon name="i-lucide-x" class="size-3.5" />
            </UIButton>
          </div>
          <UIButton
            type="button"
            variant="ghost"
            size="sm"
            icon="plus"
            class="self-start"
            @click="row.translations.push({ locale: locale, name: '' })"
          >
            {{ $t("staff.addTranslation") }}
          </UIButton>
        </div>
      </div>
    </form>

    <details>
      <summary class="cursor-pointer text-sm font-medium">
        {{ $t("staff.addPerson") }}
      </summary>
      <form class="mt-3 flex flex-col gap-3" @submit.prevent="addPerson.submit">
        <PersonPicker ref="picker" :server-id="project.creator.id" :people="[]" />
        <FormError :text="addPerson.error.value" />
        <UIButton
          icon="plus"
          type="submit"
          variant="outline"
          class="self-start"
          :disabled="addPerson.pending.value"
        >
          {{ $t("common.add") }}
        </UIButton>
      </form>
    </details>

    <details>
      <summary class="cursor-pointer text-sm font-medium">
        {{ $t("staff.addRole") }}
      </summary>
      <form class="mt-3 flex flex-col gap-3" @submit.prevent="addRole.submit">
        <UIField v-model="newName" :label="$t('person.name')" maxlength="64" required />
        <UIField
          v-model="newKey"
          :label="$t('staff.key')"
          :hint="$t('staff.keyHint')"
          pattern="[A-Za-z0-9]+"
          maxlength="8"
          required
        />
        <FormError :text="addRole.error.value" />
        <UIButton icon="plus" type="submit" variant="outline" class="self-start">
          {{ $t("common.add") }}
        </UIButton>
      </form>
    </details>

    <FormError :text="save.error.value" />
    <DialogActions :form="formId" :pending="save.pending.value" @cancel="open = false" />
  </UIDialog>
</template>

<script setup lang="ts">
interface TranslationRow {
  locale: string;
  name: string;
}

interface Row {
  key: string;
  /** The name as it is shown, without one it goes back to what it was called at first */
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

const { t, locale } = useI18n();
const auth = useAuth();
const roleName = useRoleName();
const { fail } = useNotice();
const formId = useId();

const open = defineModel<boolean>("open", { default: false });
const rows = ref<Row[]>([]);
const expanded = ref(new Set<string>());
const people = shallowRef<Person[]>([]);
const picker = useTemplateRef<{ resolve: () => Promise<Person> }>("picker");
const newName = ref("");
const newKey = ref("");
const dragging = ref<number>();
const loadingPeople = ref(false);

const normalizeTranslations = (items: TranslationRow[]) =>
  items
    .map((item) => ({ locale: item.locale.trim(), name: item.name.trim() }))
    .filter((item) => item.locale && item.name)
    .toSorted((a, b) => a.locale.localeCompare(b.locale));

const current = (): Row[] =>
  project.assignees.map(({ role, user }) => ({
    key: role.key,
    label: roleName(role),
    originalName: role.name,
    person: user?.id ?? "",
    translations: role.translations.map(({ locale: tag, name }) => ({
      locale: tag,
      name,
    })),
  }));

function toggleTranslations(key: string) {
  const next = new Set(expanded.value);

  if (next.has(key)) {
    next.delete(key);
  } else {
    next.add(key);
  }

  expanded.value = next;
}

function move(from: number, to: number) {
  if (from === to || to < 0 || to >= rows.value.length) {
    return;
  }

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

const addPerson = useSubmit(async () => {
  const person = await picker.value?.resolve();

  if (person) {
    know([person]);

    // Most likely added for a role that nobody has yet
    const free = rows.value.find((row) => !row.person);

    if (free) {
      free.person = person.id;
    }
  }
});

const addRole = useSubmit(async () => {
  const key = newKey.value.toUpperCase();

  if (rows.value.some((row) => row.key === key)) {
    throw new Error(t("errors.3007"));
  }

  const label = newName.value.trim();

  rows.value.push({
    key,
    label,
    originalName: label,
    person: "",
    translations: [],
  });
  newName.value = "";
  newKey.value = "";
});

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

watch(open, async (isOpen) => {
  if (!isOpen) {
    return;
  }

  save.error.value = undefined;
  dragging.value = undefined;
  expanded.value = new Set();
  rows.value = current();
  know(project.assignees.flatMap(({ user }) => (user ? [user] : [])));

  loadingPeople.value = true;
  try {
    const { servers } = await auth.request(PeopleQuery, { id: project.creator.id });

    know(servers.nodes[0]?.people ?? []);
  } catch (error) {
    fail(error);
  } finally {
    loadingPeople.value = false;
  }
});
</script>
