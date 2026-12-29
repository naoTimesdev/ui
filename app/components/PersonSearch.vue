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
    @submit.prevent="add(search.trim(), name)"
  >
    <UIField v-model="name" :label="$t('person.name')" maxlength="128" required />
    <UIButton
      icon="plus"
      type="submit"
      variant="outline"
      class="self-start"
      :disabled="adding.pending.value"
    >
      {{ $t("common.add") }}
    </UIButton>
  </form>
  <div v-else class="max-h-80 overflow-y-auto rounded-md border" :aria-busy="isSearching">
    <ul class="divide-y text-sm">
      <li v-if="!search.trim()">
        <button type="button" :class="ITEM" @click="$emit('choose', undefined)">
          <span
            class="flex size-8 items-center justify-center rounded-full border border-dashed text-muted-foreground"
          >
            <Icon name="i-lucide-user-x" class="size-4" />
          </span>
          {{ $t("staff.nobody") }}
          <Icon v-if="!current" name="i-lucide-check" class="ms-auto size-4 shrink-0" />
        </button>
      </li>
      <li v-for="person in known" :key="person.id">
        <button type="button" :class="ITEM" @click="$emit('choose', person)">
          <NameAvatar :name="person.username" class="size-8 text-xs" />
          <span class="min-w-0 font-semibold wrap-anywhere">{{ person.username }}</span>
          <Icon
            v-if="person.id === current"
            name="i-lucide-check"
            class="ms-auto size-4 shrink-0"
          />
        </button>
      </li>
      <li v-for="member in others" :key="member.id">
        <button
          type="button"
          :class="ITEM"
          :disabled="adding.pending.value"
          @click="add(member.id, member.username)"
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
  <p v-if="needsId" class="text-xs text-muted-foreground">
    {{ $t("person.notFoundHint") }}
  </p>
  <FormError :text="adding.error.value" />
</template>

<script setup lang="ts">
const { serverId, people, current } = defineProps<{
  serverId: string;
  /** Who can be chosen without looking for them on Discord */
  people: Person[];
  /** The ID of who is chosen now */
  current?: string;
}>();
const emit = defineEmits<{ choose: [person: Person | undefined] }>();

const ITEM =
  "flex w-full items-center gap-3 p-2 text-start transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden disabled:opacity-50";

const search = ref("");
const name = ref("");
const { found, isSearching, isId, needsId, ensure } = useDiscordPeople(serverId, search);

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
const adding = useSubmit(async () =>
  emit("choose", await ensure(wanted.id, wanted.name.trim())),
);

function add(id: string, username: string) {
  wanted = { id, name: username };
  adding.submit();
}
</script>
