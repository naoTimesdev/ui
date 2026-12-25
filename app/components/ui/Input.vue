<template>
  <input
    v-model="model"
    :class="
      cn(
        'flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm font-normal ring-offset-background transition-colors placeholder:text-muted-foreground hover:border-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
        $props.class,
      )
    "
  />
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";

defineProps<{ class?: HTMLAttributes["class"] }>();

const model = defineModel<string>();
</script>
