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
    <div class="relative flex items-center">
      <UISelect
        v-model="model"
        class="w-full"
        :disabled="!channels"
        :aria-busy="channels === undefined"
        :required
      >
        <option v-if="channels === undefined" value="">
          {{ $t("common.loading") }}
        </option>
        <template v-else>
          <option v-if="!required" value="">{{ $t("channel.none") }}</option>
          <option v-if="model && !isKnown" :value="model">{{ model }}</option>
          <optgroup v-for="[category, items] in groups" :key="category" :label="category">
            <option v-for="item in items" :key="item.id" :value="item.id">
              #{{ item.name }}
            </option>
          </optgroup>
        </template>
      </UISelect>
      <Icon
        v-if="channels === undefined"
        name="i-lucide-loader-circle"
        class="pointer-events-none absolute inset-e-9 size-4 text-muted-foreground motion-safe:animate-spin"
      />
    </div>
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
