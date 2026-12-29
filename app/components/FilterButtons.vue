<template>
  <div
    role="group"
    :aria-label="label"
    class="inline-flex max-w-full flex-wrap rounded-md border bg-muted/60 p-0.5 text-sm"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="model === option.value"
      class="rounded-sm px-3 py-1.5 font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      :class="
        model === option.value
          ? 'bg-card text-foreground shadow-xs'
          : 'text-muted-foreground hover:text-foreground'
      "
      @click="model = option.value"
    >
      {{ option.text }}
      <span v-if="option.count !== undefined" class="text-xs tabular-nums opacity-70">
        {{ option.count }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{
  label: string;
  options: { value: T; text: string; count?: number }[];
}>();

const model = defineModel<T>({ required: true });
</script>
