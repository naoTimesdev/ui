<template>
  <!-- The bot is not in there, or the API has no access to it -->
  <UIField
    v-if="channels === null"
    v-model="model"
    :label
    :hint="$t('channel.hint')"
    inputmode="numeric"
    pattern="\s*\d{15,25}\s*"
    :required
  />
  <UIField v-else :label>
    <UISelect v-model="model" :disabled="!channels" :required>
      <option v-if="!required" value="">{{ $t("channel.none") }}</option>
      <option v-if="model && !isKnown" :value="model">{{ model }}</option>
      <optgroup v-for="[category, items] in groups" :key="category" :label="category">
        <option v-for="item in items" :key="item.id" :value="item.id">
          #{{ item.name }}
        </option>
      </optgroup>
    </UISelect>
  </UIField>
</template>

<script setup lang="ts">
const { channels } = defineProps<{
  label: string;
  /** From `useChannels` */
  channels?: DiscordChannel[] | null;
  required?: boolean;
}>();

const model = defineModel<string>({ required: true });
const isKnown = computed(() => channels?.some(({ id }) => id === model.value));
const groups = computed(() =>
  Map.groupBy(channels ?? [], ({ category }) => category ?? "Discord"),
);
</script>
