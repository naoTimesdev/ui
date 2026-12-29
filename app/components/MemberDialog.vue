<template>
  <UIDialog v-model:open="open" :title="member ? member.user.username : $t('member.add')">
    <template #trigger><slot /></template>
    <form class="flex flex-col gap-4" @submit.prevent="save()">
      <UIField
        :label="$t('member.privilege')"
        :hint="$t(privilege === 'OWNER' ? 'member.ownerText' : `member.can.${privilege}`)"
      >
        <UISelect v-model="privilege">
          <option v-for="item in choices" :key="item" :value="item">
            {{ $t(`member.privileges.${item}`) }}
          </option>
        </UISelect>
      </UIField>
      <fieldset v-if="privilege === 'PROJECT_MANAGER'" class="flex flex-col gap-1.5">
        <legend class="mb-1.5 text-sm font-medium">{{ $t("nav.projects") }}</legend>
        <div class="flex max-h-56 flex-col gap-1.5 overflow-y-auto rounded-md border p-3">
          <label
            v-for="project in projects"
            :key="project.id"
            class="flex items-start gap-2 text-sm"
          >
            <input v-model="managed" type="checkbox" class="mt-1" :value="project.id" />
            <span class="wrap-anywhere">{{ project.title }}</span>
          </label>
          <p v-if="projects?.length === 0" class="text-sm">{{ $t("project.none") }}</p>
        </div>
      </fieldset>
      <template v-if="member">
        <FormError :text="error" />
        <DialogActions :pending @cancel="open = false" />
      </template>
    </form>
    <!-- Each click adds someone, so a whole group can be added in one go -->
    <template v-if="!member">
      <PersonSearch
        add
        :server-id="server.id"
        :people="outsiders"
        :disabled="pending"
        @choose="save"
      />
      <FormError :text="error" />
      <UIButton variant="outline" class="self-end" @click="open = false">
        {{ $t("staff.done") }}
      </UIButton>
    </template>
  </UIDialog>
</template>

<script setup lang="ts">
const { server, member, privileges } = defineProps<{
  server: ServerDetail;
  /** Who to change, or nobody to add someone */
  member?: ServerMember;
  privileges: Privilege[];
}>();
const emit = defineEmits<{ saved: [] }>();

const { t } = useI18n();
const auth = useAuth();
const { tell } = useNotice();
const open = ref(false);
const privilege = ref<Privilege>("MANAGER");
const managed = ref<string[]>([]);
const projects = shallowRef<{ id: string; title: string }[]>();

// Someone has to be a member before the server can be passed on to them
const choices = computed(() =>
  privileges.filter((item) => member || item !== "OWNER").toReversed(),
);
const outsiders = computed(() =>
  (server.people ?? []).filter(
    ({ id }) => !server.owners.some(({ user }) => user.id === id),
  ),
);

let chosen: Person | undefined;
const { pending, error, submit } = useSubmit(async () => {
  const person = member?.user ?? chosen;

  if (!person) {
    return;
  }

  // Discord also finds the members, and this would change their rights
  if (!member && server.owners.some(({ user }) => user.id === person.id)) {
    throw new Error(t("member.exists", { name: person.username }));
  }

  await auth.request(SetMemberMutation, {
    id: server.id,
    userId: person.id,
    privilege: privilege.value,
    projectIds: privilege.value === "PROJECT_MANAGER" ? managed.value : [],
  });

  if (member) {
    open.value = false;
  } else {
    tell(t("member.added", { name: person.username }));
  }

  emit("saved");
});

function save(person?: Person) {
  chosen = person;
  submit();
}

/** Every project of the server, 100 at a time */
async function loadProjects() {
  const found: { id: string; title: string }[] = [];
  let cursor: string | null = null;

  do {
    const { projects: page }: ResultOf<typeof ProjectNamesQuery> = await auth.request(
      ProjectNamesQuery,
      { serverId: server.id, cursor },
    );

    found.push(...page.nodes);
    cursor = page.pageInfo.nextCursor;
  } while (cursor);

  projects.value = found;
}

watch(open, () => {
  error.value = undefined;
  privilege.value = member?.privilege ?? "MANAGER";
  managed.value = [...(member?.extras ?? [])];
});
watch([open, privilege], async () => {
  if (open.value && privilege.value === "PROJECT_MANAGER" && !projects.value) {
    await loadProjects().catch((cause) => (error.value = String(cause)));
  }
});
</script>
