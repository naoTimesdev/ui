<template>
  <SearchInput
    v-model="search"
    class="max-w-none"
    :label="$t('project.search')"
    :loading="isSearching"
  />
  <ul class="max-h-80 divide-y overflow-y-auto rounded-md border text-sm empty:hidden">
    <li v-for="other in others" :key="other.id">
      <button
        type="button"
        class="flex w-full flex-col gap-0.5 p-2 text-start transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden"
        @click="$emit('choose', other)"
      >
        <span class="font-semibold wrap-anywhere">{{ other.title }}</span>
        <span class="text-xs wrap-anywhere text-muted-foreground">
          {{ staffOf(other) || $t("staff.copyEmpty") }}
        </span>
      </button>
    </li>
  </ul>
  <p v-if="others?.length === 0" class="text-sm">{{ $t("project.nothingFound") }}</p>
</template>

<script setup lang="ts">
/** Another project of the server, to have the same staff */
const { serverId, except } = defineProps<{ serverId: string; except?: string }>();
defineEmits<{ choose: [project: Project] }>();

const auth = useAuth();
const { fail } = useNotice();
const search = ref("");
const others = shallowRef<Project[]>();
const isSearching = ref(false);
let latest = 0;

async function find() {
  const request = ++latest;

  isSearching.value = true;

  try {
    const { projects } = await auth.request(ProjectsQuery, {
      serverIds: [serverId],
      search: search.value.trim() || null,
    });

    // Typing on makes older answers useless
    if (request === latest) {
      others.value = projects.nodes.filter(({ id }) => id !== except);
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

watchDebounced(search, find, { debounce: 250 });
void find();
</script>
