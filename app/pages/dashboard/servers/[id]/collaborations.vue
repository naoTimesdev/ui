<template>
  <h1 class="text-xl font-semibold">{{ $t("collab.header") }}</h1>
  <CollabInvites @accepted="load().catch(fail)" />
  <template v-if="projects">
    <UIPanel v-if="sent.length || projects.length" flush>
      <div
        v-for="invite in sent"
        :key="invite.id"
        class="flex items-center gap-4 px-4 py-3 text-sm sm:px-5"
      >
        <img
          :src="imageUrl(invite.source.project.poster.image.url)"
          alt=""
          loading="lazy"
          class="h-14 w-10 shrink-0 rounded-sm bg-muted object-cover"
        />
        <div class="min-w-0 flex-1">
          <NuxtLink
            :to="`/dashboard/projects/${invite.source.project.id}`"
            class="font-medium wrap-anywhere underline-offset-4 hover:underline"
          >
            {{ invite.source.project.title }}
          </NuxtLink>
          <p class="wrap-anywhere text-yellow-700 dark:text-yellow-400">
            {{ $t("collab.waiting", { server: invite.target.server.name }) }}
          </p>
        </div>
        <UIButton
          icon="undo-2"
          size="sm"
          variant="outline"
          :disabled="pending"
          @click="retract(invite)"
        >
          {{ $t("collab.retract") }}
        </UIButton>
      </div>
      <div
        v-for="project in projects"
        :key="project.id"
        class="flex items-center gap-4 px-4 py-3 text-sm sm:px-5"
      >
        <img
          :src="imageUrl(project.poster.image.url)"
          alt=""
          loading="lazy"
          class="h-14 w-10 shrink-0 rounded-sm bg-muted object-cover"
        />
        <div class="min-w-0">
          <NuxtLink
            :to="`/dashboard/projects/${project.id}`"
            class="font-medium wrap-anywhere underline-offset-4 hover:underline"
          >
            {{ project.title }}
          </NuxtLink>
          <p class="wrap-anywhere text-muted-foreground">
            {{ $t("embed.card.collabWith", [partners(project)]) }}
          </p>
        </div>
      </div>
    </UIPanel>
    <EmptyState v-else icon="i-lucide-handshake" :text="$t('collab.none')" />
  </template>
  <LoadingBlocks v-else :count="3" block="h-20" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const id = useRoute().params.id as string;
const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

const projects = shallowRef<Collaboration[]>();
const sent = shallowRef<Invite[]>([]);
const pending = ref(false);

const partners = ({ collaboration }: Collaboration) =>
  collaboration?.servers.map(({ name }) => name).join(", ") ?? "";

async function load() {
  const [running, invites] = await Promise.all([
    auth.request(CollaborationsQuery, { id }),
    auth.request(InvitesQuery, { ids: [id] }),
  ]);

  sent.value = invites.servers.nodes.flatMap((server) =>
    server.collaborationInvites.filter(({ source }) => source.server.id === id),
  );
  projects.value = running.servers.nodes[0]?.collaboratingProjects ?? [];
}

async function retract(invite: Invite) {
  pending.value = true;

  try {
    await auth.request(RetractInviteMutation, { id: invite.id });
  } catch (error) {
    fail(error);
  } finally {
    pending.value = false;
    // Also after an error, someone may have answered it
    await load().catch(fail);
  }
}

onMounted(() => {
  servers.activeId = id;
  load().catch(fail);
});
useHead({ title: () => t("collab.header") });
</script>
