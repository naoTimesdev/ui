<template>
  <UIDialog v-model:open="open" :title="$t('collab.header')">
    <template #trigger><slot /></template>
    <ul v-if="partners.length || sent.length" class="flex flex-col text-sm">
      <li v-for="partner in partners" :key="partner.id" class="border-t py-3">
        {{ partner.name }}
      </li>
      <li
        v-for="invite in sent"
        :key="invite.id"
        class="flex items-center gap-3 border-t py-2"
      >
        <span class="min-w-0 grow wrap-anywhere">
          {{ $t("collab.waiting", { server: invite.target.server.name }) }}
        </span>
        <UIButton
          size="sm"
          variant="ghost"
          :disabled="retract.pending.value"
          @click="retractInvite(invite.id)"
        >
          {{ $t("collab.retract") }}
        </UIButton>
      </li>
    </ul>
    <FormError :text="retract.error.value" />

    <form class="flex flex-col gap-4" @submit.prevent="invite.submit">
      <UIField
        v-model="serverId"
        :label="$t('collab.serverId')"
        :hint="$t('collab.serverIdHint')"
        autocomplete="off"
        required
      />
      <p v-if="found" class="text-sm" role="status">
        {{ $t("collab.found", { server: found.name }) }}
      </p>
      <FormError :text="invite.error.value" />
      <DialogActions
        :pending="invite.pending.value"
        :action="$t(found ? 'collab.invite' : 'collab.find')"
        @cancel="open = false"
      >
        <ConfirmDialog
          v-if="project.collaboration"
          :title="$t('collab.leaveTitle')"
          :text="$t('collab.leaveText')"
          :action="$t('collab.leave')"
          :run="leave"
        >
          <UIButton variant="ghost" class="mr-auto">{{ $t("collab.leave") }}</UIButton>
        </ConfirmDialog>
      </DialogActions>
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
const { project } = defineProps<{
  project: ProjectDetail;
  /** The other servers in it */
  partners: { id: string; name: string }[];
}>();
const emit = defineEmits<{ change: [] }>();

const { t } = useI18n();
const auth = useAuth();
const { tell, fail } = useNotice();
const open = ref(false);
const sent = shallowRef<Invite[]>([]);
const serverId = ref("");
const found = shallowRef<{ id: string; name: string }>();

async function load() {
  const { servers } = await auth.request(InvitesQuery, { ids: [project.creator.id] });
  const invites = servers.nodes.flatMap((server) => server.collaborationInvites);

  sent.value = invites.filter(({ source }) => source.project.id === project.id);
}

// First show who it is, so that nobody invites a stranger because of a typo
const invite = useSubmit(async () => {
  if (!found.value) {
    const { findServer } = await auth.request(FindServerQuery, { id: serverId.value });

    if (!findServer) {
      throw new Error(t("errors.2001"));
    }

    found.value = findServer;

    return;
  }

  await auth.request(InviteMutation, {
    input: { project: project.id, targetServer: found.value.id },
  });
  serverId.value = "";
  await load();
});

const retract = useSubmit(async () => {
  await auth.request(RetractInviteMutation, { id: retracting });
  await load();
});
let retracting = "";

function retractInvite(id: string) {
  retracting = id;
  void retract.submit();
}

async function leave() {
  if (project.collaboration) {
    await auth.request(LeaveCollabMutation, {
      id: project.collaboration.id,
      project: project.id,
    });
    open.value = false;
    tell(t("common.saved"));
    emit("change");
  }
}

watch(serverId, () => {
  found.value = undefined;
});
watch(open, (isOpen) => {
  invite.error.value = undefined;
  retract.error.value = undefined;
  serverId.value = "";

  if (isOpen) {
    load().catch(fail);
  }
});
</script>
