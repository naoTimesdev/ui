<template>
  <template v-if="found">
    <header class="flex items-center gap-4">
      <NameAvatar
        :name="found.user.username"
        :image="found.user.avatar"
        class="size-14"
      />
      <div class="min-w-0">
        <h1 class="text-xl font-semibold wrap-anywhere">
          {{ found.user.username }}
          <UIBadge v-if="found.user.kind !== 'USER'" accent class="ms-1">
            {{ $t("user.admin") }}
          </UIBadge>
        </h1>
        <UserFacts :user="found.user" />
      </div>
    </header>
    <div class="grid items-start gap-6 lg:grid-cols-2">
      <UIPanel :title="$t('user.servers')" flush>
        <ul class="divide-y text-sm">
          <li
            v-for="server in found.servers"
            :key="server.id"
            class="flex items-center gap-3 px-4 py-2.5 sm:px-5"
          >
            <NameAvatar
              :name="server.name"
              :image="server.avatar"
              class="size-7 rounded-sm text-xs"
            />
            <NuxtLink
              :to="`/dashboard/servers/${server.id}`"
              class="me-auto min-w-0 font-medium wrap-anywhere hover:underline"
            >
              {{ server.name }}
            </NuxtLink>
            <span class="text-end text-muted-foreground">
              {{ $t(`member.privileges.${server.privilege}`) }}
            </span>
          </li>
        </ul>
        <p v-if="!found.servers.length" class="px-4 py-3 text-sm sm:px-5">
          {{ $t("user.noServers") }}
        </p>
      </UIPanel>
      <UIPanel :title="$t('nav.projects')" flush>
        <ul class="max-h-96 divide-y overflow-y-auto text-sm">
          <li
            v-for="project in found.projects"
            :key="project.id"
            class="flex items-baseline justify-between gap-4 px-4 py-2.5 sm:px-5"
          >
            <NuxtLink
              :to="`/dashboard/projects/${project.id}`"
              class="min-w-0 font-medium wrap-anywhere hover:underline"
            >
              {{ project.title }}
            </NuxtLink>
            <span class="shrink-0 text-end text-muted-foreground">{{
              project.roles
            }}</span>
          </li>
        </ul>
        <p v-if="!found.projects.length" class="px-4 py-3 text-sm sm:px-5">
          {{ $t("user.noProjects") }}
        </p>
      </UIPanel>
    </div>
    <EventLog :user-id="id" />
  </template>
  <EmptyState v-else-if="missing" icon="i-lucide-users" :text="$t('user.missing')" />
  <LoadingBlocks v-else :count="2" block="first:h-14 h-60" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const id = useRoute().params.id as string;
const auth = useAuth();
const { fail } = useNotice();
const missing = ref(false);
const answer = shallowRef<ResultOf<typeof UserQuery>>();
const found = computed(() => {
  const user = answer.value?.users.nodes[0];

  return (
    answer.value &&
    user && {
      user,
      servers: answer.value.servers.nodes.map((server) => ({
        ...server,
        privilege: server.owners.find((owner) => owner.user.id === id)!.privilege,
      })),
      projects: answer.value.projects.nodes.map((project) => ({
        ...project,
        roles: project.assignees
          .filter((assignee) => assignee.user?.id === id)
          .map(({ role }) => role.key)
          .join(", "),
      })),
    }
  );
});

onMounted(async () => {
  try {
    answer.value = await auth.request(UserQuery, { id });
  } catch (error) {
    fail(error);
  }

  missing.value = !found.value;
});
useHead({ title: () => found.value?.user.username });
</script>
