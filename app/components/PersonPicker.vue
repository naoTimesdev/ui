<template>
  <UIField v-if="people.length" :label="$t('person.label')">
    <UISelect v-model="chosen">
      <option v-for="person in people" :key="person.id" :value="person.id">
        {{ person.username }}
      </option>
      <option :value="SOMEONE_NEW">{{ $t("person.new") }}</option>
    </UISelect>
  </UIField>
  <template v-if="chosen === SOMEONE_NEW">
    <div v-if="member" class="flex items-center gap-3 rounded-md border p-2 text-sm">
      <DiscordMember :member />
      <UIButton
        size="icon"
        variant="ghost"
        class="ms-auto"
        :aria-label="$t('person.change')"
        @click="member = undefined"
      >
        <Icon name="i-lucide-x" class="size-4" />
      </UIButton>
    </div>
    <template v-else>
      <UIField
        v-model="search"
        :label="$t('person.search')"
        :hint="needsId ? $t('person.discordIdHint') : undefined"
        type="search"
        autocomplete="off"
        maxlength="32"
        required
      />
      <UIField
        v-if="isId"
        v-model="name"
        :label="$t('person.name')"
        maxlength="128"
        required
      />
      <template v-else>
        <p
          v-if="isSearching"
          role="status"
          class="flex items-center gap-2 text-xs text-muted-foreground"
        >
          <Icon
            name="i-lucide-loader-circle"
            class="size-3.5 shrink-0 motion-safe:animate-spin"
          />
          {{ $t("common.loading") }}
        </p>
        <LoadingBlocks v-if="isSearching && !found?.length" :count="3" block="h-12" />
        <ul
          v-else-if="found?.length"
          class="max-h-64 divide-y overflow-y-auto rounded-md border transition-opacity"
          :class="{ 'opacity-60': isSearching }"
          :aria-busy="isSearching"
        >
          <li v-for="item in found" :key="item.id">
            <button
              type="button"
              class="flex w-full items-center gap-3 p-2 text-start text-sm transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden"
              @click="member = item"
            >
              <DiscordMember :member="item" />
            </button>
          </li>
        </ul>
        <p v-else-if="found && !isSearching" class="text-sm">
          {{ $t("project.nothingFound") }}
        </p>
      </template>
    </template>
  </template>
</template>

<script setup lang="ts">
const { serverId, people } = defineProps<{
  serverId: string;
  /** Who can be chosen without looking for them on Discord */
  people: Person[];
}>();

const SOMEONE_NEW = "";

const { t } = useI18n();
const auth = useAuth();
const chosen = ref(people[0]?.id ?? SOMEONE_NEW);
const search = ref("");
const name = ref("");
/** `null` if the API cannot look there, then only an ID works */
const found = shallowRef<DiscordPerson[] | null>();
const member = shallowRef<DiscordPerson>();
const isSearching = ref(false);
let latest = 0;

const isId = computed(() => /^\d{15,20}$/.test(search.value.trim()));
const needsId = computed(
  () => !isId.value && (found.value === null || found.value?.length === 0),
);

async function find() {
  const query = search.value.trim();
  const current = ++latest;

  if (!query || isId.value) {
    found.value = undefined;

    return;
  }

  isSearching.value = true;

  const answer = await auth
    .request(DiscordMembersQuery, { id: serverId, search: query })
    .catch(() => undefined);

  // Typing on makes older answers useless
  if (current === latest) {
    found.value = answer?.servers.nodes[0]?.discordMembers ?? null;
    isSearching.value = false;
  }
}

/** The chosen person, someone new gets an account that waits for them to log in */
async function resolve(): Promise<Person> {
  const known = people.find(({ id }) => id === chosen.value);

  if (known) {
    return known;
  }

  if (!member.value && !isId.value) {
    throw new Error(t("person.choose"));
  }

  const { ensureDiscordUser } = await auth.request(EnsurePersonMutation, {
    discordId: member.value?.id ?? search.value.trim(),
    name: member.value?.username ?? name.value.trim(),
    serverId,
  });

  member.value = undefined;
  search.value = "";
  name.value = "";

  return ensureDiscordUser;
}

watchDebounced(search, find, { debounce: 250 });
defineExpose({ resolve });
</script>
