<template>
  <select
    v-model="model"
    :class="
      cn(
        'h-10 rounded-md border border-input bg-card ps-3 pe-9 text-sm font-normal transition-colors hover:border-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
        $props.class,
      )
    "
  >
    <slot />
  </select>
</template>

<script setup lang="ts" generic="T extends string">
import type { HTMLAttributes } from "vue";

defineProps<{ class?: HTMLAttributes["class"] }>();

const model = defineModel<T>();
</script>
