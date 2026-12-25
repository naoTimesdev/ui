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

/** The ID of the chosen person, someone new gets a place to log in to later */
async function resolve() {
  if (chosen.value !== SOMEONE_NEW) {
    return chosen.value;
  }

  const { ensureDiscordUser } = await auth.request(EnsurePersonMutation, {
    discordId: discordId.value.trim(),
    name: name.value.trim(),
    serverId,
  });

  return ensureDiscordUser.id;
}

defineExpose({ resolve });
</script>
