<template>
  <ul v-if="invites.length" class="flex flex-col gap-3">
    <li
      v-for="invite in invites"
      :key="invite.id"
      class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border bg-card p-4 text-sm"
    >
      <Icon name="i-lucide-handshake" class="size-5 shrink-0 text-primary" />
      <p class="min-w-0 grow basis-52 wrap-anywhere">
        {{
          $t("collab.incoming", {
            source: invite.source.server.name,
            target: invite.target.server.name,
            title: invite.source.project.title,
          })
        }}
        <span class="block text-xs text-muted-foreground">
          {{
            invite.target.project
              ? $t("collab.links", { title: invite.target.project.title })
              : $t("collab.copies")
          }}
        </span>
      </p>
      <div class="flex gap-2">
        <UIButton
          icon="check"
          size="sm"
          :disabled="pending"
          @click="answer(invite, true)"
        >
          {{ $t("collab.accept") }}
        </UIButton>
        <UIButton
          icon="x"
          size="sm"
          variant="outline"
          :disabled="pending"
          @click="answer(invite, false)"
        >
          {{ $t("collab.deny") }}
        </UIButton>
      </div>
    </li>
  </ul>
</template>

<script setup lang="ts">
const emit = defineEmits<{ accepted: [] }>();

const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();
const invites = shallowRef<Invite[]>([]);
const pending = ref(false);

/** The servers whose invites the user may answer */
const ids = computed(() =>
  (servers.active ? [servers.active] : servers.servers)
    .map(({ id }) => id)
    .filter((id) => servers.isAtLeast(id, "MANAGER")),
);

async function load() {
  const wanted = ids.value;
  const { servers: found } = wanted.length
    ? await auth.request(InvitesQuery, { ids: wanted })
    : { servers: { nodes: [] } };

  // Someone can choose another server in the meantime
  if (wanted === ids.value) {
    invites.value = found.nodes.flatMap((server) =>
      server.collaborationInvites.filter(({ target }) => target.server.id === server.id),
    );
  }
}

async function answer(invite: Invite, isAccepted: boolean) {
  pending.value = true;

  try {
    if (isAccepted) {
      await auth.request(AcceptInviteMutation, { id: invite.id });
      emit("accepted");
    } else {
      await auth.request(DenyInviteMutation, { id: invite.id });
    }
  } catch (error) {
    fail(error);
  } finally {
    pending.value = false;
    // Also after an error, someone else may have answered it
    await load().catch(fail);
  }
}

watchImmediate(ids, () => {
  load().catch(fail);
});
</script>
