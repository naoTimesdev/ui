<template>
  <UIDialog v-model:open="open" :title="$t('collab.header')">
    <template #trigger><slot /></template>
    <ul v-if="partners.length || sent.length" class="flex flex-col border-b text-sm">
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
          :disabled="pending"
          @click="run(RetractInviteMutation, { id: invite.id })"
        >
          {{ $t("collab.retract") }}
        </UIButton>
      </li>
    </ul>

    <UIField :label="$t('collab.inviteServer')">
      <UIInput
        v-model="search"
        type="search"
        autocomplete="off"
        :placeholder="$t('collab.search')"
      />
    </UIField>
    <ul v-if="found" class="flex flex-col" :aria-busy="isSearching">
      <li
        v-for="server in found"
        :key="server.id"
        class="flex items-center gap-3 border-t py-2 text-sm"
      >
        <UIAvatar class="size-8 rounded-md">
          <UIAvatarImage v-if="server.avatar" :src="imageUrl(server.avatar.url)" alt="" />
          <UIAvatarFallback>{{ initials(server.name) }}</UIAvatarFallback>
        </UIAvatar>
        <span class="min-w-0 grow wrap-anywhere">{{ server.name }}</span>
        <UIButton
          size="sm"
          variant="outline"
          :disabled="pending"
          :aria-label="$t('collab.inviteName', { name: server.name })"
          @click="
            run(InviteMutation, {
              input: { project: project.id, targetServer: server.id },
            })
          "
        >
          {{ $t("collab.invite") }}
        </UIButton>
      </li>
      <li v-if="found.length === 0" class="py-2 text-sm">
        {{ $t("project.nothingFound") }}
      </li>
    </ul>
    <FormError :text="error" />

    <ConfirmDialog
      v-if="project.collaboration"
      :title="$t('collab.leaveTitle')"
      :text="$t('collab.leaveText')"
      :action="$t('collab.leave')"
      :run="leave"
    >
      <UIButton variant="ghost" class="self-start">{{ $t("collab.leave") }}</UIButton>
    </ConfirmDialog>
  </UIDialog>
</template>

<script setup lang="ts">
import type { TadaDocumentNode } from "gql.tada";

const { project, partners } = defineProps<{
  project: ProjectDetail;
  /** The other servers in it */
  partners: { id: string; name: string }[];
}>();
const emit = defineEmits<{ change: [] }>();

const { t } = useI18n();
const auth = useAuth();
const { tell, errorText } = useNotice();
const open = ref(false);
const sent = shallowRef<Invite[]>([]);
const search = ref("");
const results = shallowRef<ServerPreview[]>();
const isSearching = ref(false);
const pending = ref(false);
const error = ref<string>();
let latest = 0;

/** Without the ones that take part or are invited already */
const found = computed(() => {
  const known = new Set([
    project.creator.id,
    ...partners.map(({ id }) => id),
    ...sent.value.map(({ target }) => target.server.id),
  ]);

  return results.value?.filter(({ id }) => !known.has(id));
});

async function load() {
  const { servers } = await auth.request(InvitesQuery, { ids: [project.creator.id] });
  const invites = servers.nodes.flatMap((server) => server.collaborationInvites);

  sent.value = invites.filter(({ source }) => source.project.id === project.id);
}

async function find() {
  const query = search.value.trim();
  const current = ++latest;

  error.value = undefined;

  if (!query) {
    results.value = undefined;

    return;
  }

  isSearching.value = true;

  try {
    const { searchServers } = await auth.request(SearchServersQuery, { query });

    // Typing on makes older answers useless
    if (current === latest) {
      results.value = searchServers;
    }
  } catch (cause) {
    error.value = errorText(cause);
  } finally {
    if (current === latest) {
      isSearching.value = false;
    }
  }
}

/** Send or retract an invite */
async function run<R, V>(document: TadaDocumentNode<R, V>, variables: V) {
  pending.value = true;
  error.value = undefined;

  try {
    await auth.request(document, variables);
    await load();
  } catch (cause) {
    error.value = errorText(cause);
  } finally {
    pending.value = false;
  }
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

watchDebounced(search, find, { debounce: 250 });
watch(open, async (isOpen) => {
  search.value = "";
  results.value = undefined;
  error.value = undefined;

  if (isOpen) {
    await load().catch((cause) => (error.value = errorText(cause)));
  }
});
</script>
