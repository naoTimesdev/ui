<template>
  <SearchInput
    v-model="search"
    class="max-w-none"
    :label="$t('person.search')"
    :loading="isSearching"
  />
  <form
    v-if="isId"
    class="flex flex-col gap-3"
    @submit.prevent="chooseNew(search.trim(), name)"
  >
    <UIField v-model="name" :label="$t('person.name')" maxlength="128" required />
    <UIButton
      icon="plus"
      type="submit"
      variant="outline"
      class="self-start"
      :disabled="isBusy"
    >
      {{ $t("common.add") }}
    </UIButton>
  </form>
  <div
    v-else-if="!add || people.length || search.trim()"
    class="max-h-80 overflow-y-auto rounded-md border"
    :aria-busy="isSearching"
  >
    <ul class="divide-y text-sm">
      <li v-if="!add && !search.trim()">
        <button type="button" :class="ITEM" @click="choose()">
          <span
            class="flex size-8 items-center justify-center rounded-full border border-dashed text-muted-foreground"
          >
            <Icon name="i-lucide-user-x" class="size-4" />
          </span>
          {{ nobody ?? $t("staff.nobody") }}
          <Icon v-if="!current" name="i-lucide-check" class="ms-auto size-4 shrink-0" />
        </button>
      </li>
      <li v-for="person in known" :key="person.id">
        <button type="button" :class="ITEM" :disabled="isBusy" @click="choose(person)">
          <NameAvatar :name="person.username" class="size-8 text-xs" />
          <span class="min-w-0 font-semibold wrap-anywhere">{{ person.username }}</span>
          <Icon
            v-if="add || person.id === current"
            :name="add ? 'i-lucide-plus' : 'i-lucide-check'"
            class="ms-auto size-4 shrink-0"
          />
        </button>
      </li>
      <li v-for="member in others" :key="member.id">
        <button
          type="button"
          :class="ITEM"
          :disabled="isBusy"
          @click="chooseNew(member.id, member.username)"
        >
          <DiscordMember :member />
          <UIBadge class="ms-auto">Discord</UIBadge>
        </button>
      </li>
    </ul>
    <p
      v-if="search.trim() && !isSearching && found !== undefined && isEmpty"
      class="p-3 text-sm"
    >
      {{ $t("project.nothingFound") }}
    </p>
  </div>
  <p
    v-if="needsId || (add && !people.length && !isId)"
    class="text-xs text-muted-foreground"
  >
    {{ $t("person.notFoundHint") }}
  </p>
  <FormError :text="adding.error.value" />
</template>

<script setup lang="ts">
const { serverId, people, current, add, nobody, disabled } = defineProps<{
  serverId: string;
  /** Who can be chosen without looking for them on Discord */
  people: Person[];
  /** The ID of who is chosen now */
  current?: string;
  /** To add someone instead of choosing one, so nobody is not an answer */
  add?: boolean;
  /** What it means to choose no one, if not that */
  nobody?: string;
  disabled?: boolean;
}>();
const emit = defineEmits<{ choose: [person: Person | undefined] }>();

const ITEM =
  "flex w-full items-center gap-3 p-2 text-start transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden disabled:opacity-50";

const auth = useAuth();
const search = ref("");
const name = ref("");

// Finds people in the Discord server that is linked to this server
/** `null` if the API cannot look there, then only an ID works */
const found = shallowRef<DiscordPerson[] | null>();
const isSearching = ref(false);
let latest = 0;

const isId = computed(() => /^\d{15,20}$/.test(search.value.trim()));
const needsId = computed(
  () => !isId.value && (found.value === null || found.value?.length === 0),
);

async function find() {
  const query = search.value.trim();
  const request = ++latest;

  if (!query || isId.value) {
    found.value = undefined;
    isSearching.value = false;

    return;
  }

  isSearching.value = true;

  const answer = await auth
    .request(DiscordMembersQuery, { id: serverId, search: query })
    .catch(() => undefined);

  // Typing on makes older answers useless
  if (request === latest) {
    found.value = answer?.servers.nodes[0]?.discordMembers ?? null;
    isSearching.value = false;
  }
}

watchDebounced(search, find, { debounce: 250 });

const known = computed(() => {
  const query = search.value.trim().toLowerCase();

  return people.filter(({ username }) => username.toLowerCase().includes(query));
});
/** The ones on Discord that are not in the list already */
const others = computed(() =>
  search.value.trim()
    ? (found.value ?? []).filter(
        (member) => !known.value.some(({ username }) => username === member.username),
      )
    : [],
);
const isEmpty = computed(() => known.value.length === 0 && others.value.length === 0);

let wanted: { id: string; name: string };
/** Someone new gets an account that waits for them to log in */
const adding = useSubmit(async () => {
  const { ensureDiscordUser } = await auth.request(EnsurePersonMutation, {
    discordId: wanted.id,
    name: wanted.name.trim(),
    serverId,
  });

  choose(ensureDiscordUser);
});
const isBusy = computed(() => disabled || adding.pending.value);

function chooseNew(id: string, username: string) {
  wanted = { id, name: username };
  adding.submit();
}

function choose(person?: Person) {
  search.value = name.value = "";
  emit("choose", person);
}
</script>
