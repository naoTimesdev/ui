<template>
  <UIDialog v-model:open="open" :title="member ? member.user.username : $t('member.add')">
    <template #trigger><slot /></template>
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <PersonPicker
        v-if="!member"
        ref="picker"
        :server-id="server.id"
        :people="outsiders"
      />
      <UIField :label="$t('member.privilege')">
        <UISelect v-model="privilege">
          <option v-for="item in privileges" :key="item" :value="item">
            {{ $t(`member.privileges.${item}`) }}
          </option>
        </UISelect>
      </UIField>
      <p v-if="privilege === 'OWNER'" class="text-sm">{{ $t("member.ownerText") }}</p>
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
      <FormError :text="error" />
      <div class="flex justify-end gap-2">
        <UIButton variant="outline" @click="open = false">
          {{ $t("common.cancel") }}
        </UIButton>
        <UIButton type="submit" :disabled="pending">{{ $t("common.save") }}</UIButton>
      </div>
    </form>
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

const auth = useAuth();
const open = ref(false);
const picker = useTemplateRef<{ resolve: () => Promise<string> }>("picker");
const privilege = ref<Privilege>("MANAGER");
const managed = ref<string[]>([]);
const projects = shallowRef<{ id: string; title: string }[]>();

const outsiders = computed(() =>
  (server.people ?? []).filter(
    ({ id }) => !server.owners.some(({ user }) => user.id === id),
  ),
);

const { pending, error, submit } = useSubmit(async () => {
  const userId = member?.user.id ?? (await picker.value?.resolve());

  if (userId) {
    await auth.request(SetMemberMutation, {
      id: server.id,
      userId,
      privilege: privilege.value,
      projectIds: privilege.value === "PROJECT_MANAGER" ? managed.value : [],
    });
    open.value = false;
    emit("saved");
  }
});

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
  privilege.value = member?.privilege ?? privileges[0] ?? "MANAGER";
  managed.value = [...(member?.extras ?? [])];
});
watch([open, privilege], async () => {
  if (open.value && privilege.value === "PROJECT_MANAGER" && !projects.value) {
    await loadProjects().catch((cause) => (error.value = String(cause)));
  }
});
</script>
