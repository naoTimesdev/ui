<template>
  <div :class="cn('relative w-full max-w-sm min-w-0', $props.class)">
    <Icon
      name="i-lucide-search"
      class="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
    />
    <UIInput
      v-model="model"
      type="search"
      class="ps-9"
      :autofocus
      :placeholder="label"
      :aria-label="label"
    />
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";

defineProps<{ label: string; autofocus?: boolean; class?: HTMLAttributes["class"] }>();

const model = defineModel<string>();
</script>
