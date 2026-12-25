<template>
  <UIDialog v-model:open="open" :title="$t('project.staff')">
    <template #trigger><slot /></template>
    <form :id="formId" class="flex flex-col gap-2" @submit.prevent="save.submit">
      <div v-for="row in rows" :key="row.key" class="flex items-center gap-2">
        <UIInput
          v-model="row.label"
          class="w-2/5 shrink-0"
          maxlength="64"
          :required="!defaultRoleName(row.key)"
          :placeholder="row.key"
          :title="row.key"
          :aria-label="$t('staff.roleName', { key: row.key })"
        />
        <UISelect
          v-model="row.person"
          class="w-full min-w-0"
          :aria-label="$t('staff.person', { name: row.label || row.key })"
        >
          <option value="">-</option>
          <option v-for="person in people" :key="person.id" :value="person.id">
            {{ person.username }}
          </option>
        </UISelect>
        <UIButton
          size="icon"
          variant="ghost"
          :aria-label="$t('staff.removeRole', { name: row.label || row.key })"
          @click="rows = rows.filter((other) => other !== row)"
        >
          <Icon name="i-lucide-x" class="size-4" />
        </UIButton>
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
interface Row {
  key: string;
  /** The name as it is shown, without one it goes back to what it was called at first */
  label: string;
  /** The ID of who does it, empty for nobody */
  person: string;
}

const { project } = defineProps<{ project: ProjectDetail }>();
const emit = defineEmits<{ change: [project: ProjectDetail] }>();

const { t } = useI18n();
const auth = useAuth();
const roleName = useRoleName();
const { fail } = useNotice();
const formId = useId();

const open = defineModel<boolean>("open", { default: false });
const rows = ref<Row[]>([]);
const people = shallowRef<Person[]>([]);
const picker = useTemplateRef<{ resolve: () => Promise<Person> }>("picker");
const newName = ref("");
const newKey = ref("");

const current = () =>
  project.assignees.map(({ role, user }) => ({
    key: role.key,
    label: roleName(role),
    person: user?.id ?? "",
  }));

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

  rows.value.push({ key, label: newName.value.trim(), person: "" });
  newName.value = "";
  newKey.value = "";
});

const save = useSubmit(async () => {
  const before = new Map(current().map((row) => [row.key, row]));
  const after = new Set(rows.value.map((row) => row.key));
  const roles = [
    ...[...before.values()]
      .filter(({ key }) => !after.has(key))
      .map(({ key, label }) => ({
        action: "REMOVE" as const,
        role: { key, name: label },
      })),
    ...rows.value
      .filter(({ key, label }) => label.trim() !== before.get(key)?.label)
      .map(({ key, label }) => ({
        action: before.has(key) ? ("UPDATE" as const) : ("ADD" as const),
        role: { key, name: label.trim() || (defaultRoleName(key) ?? key) },
      })),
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
