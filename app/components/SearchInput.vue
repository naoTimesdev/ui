<template>
  <div :class="cn('relative w-full max-w-sm min-w-0', $props.class)">
    <Icon
      :name="loading ? 'i-lucide-loader-circle' : 'i-lucide-search'"
      class="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
      :class="{ 'motion-safe:animate-spin': loading }"
    />
    <UIInput
      v-model="model"
      type="search"
      class="ps-9"
      :autofocus
      :placeholder="label"
      :aria-label="label"
      :aria-busy="loading"
    />
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";

defineProps<{
  label: string;
  autofocus?: boolean;
  loading?: boolean;
  class?: HTMLAttributes["class"];
}>();

const model = defineModel<string>();
</script>
