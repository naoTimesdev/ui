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
    <UIField
      v-model="discordId"
      :label="$t('person.discordId')"
      :hint="$t('person.discordIdHint')"
      inputmode="numeric"
      pattern="\d{15,20}"
      required
    />
    <UIField v-model="name" :label="$t('person.name')" maxlength="128" required />
  </template>
</template>

<script setup lang="ts">
const { serverId, people } = defineProps<{
  serverId: string;
  /** Who can be chosen without knowing their Discord ID */
  people: Person[];
}>();

const SOMEONE_NEW = "";

const auth = useAuth();
const chosen = ref(people[0]?.id ?? SOMEONE_NEW);
const discordId = ref("");
const name = ref("");

/** The chosen person, someone new gets an account that waits for them to log in */
async function resolve(): Promise<Person> {
  const known = people.find(({ id }) => id === chosen.value);

  if (known) {
    return known;
  }

  const { ensureDiscordUser } = await auth.request(EnsurePersonMutation, {
    discordId: discordId.value.trim(),
    name: name.value.trim(),
    serverId,
  });

  discordId.value = "";
  name.value = "";

  return ensureDiscordUser;
}

defineExpose({ resolve });
</script>
