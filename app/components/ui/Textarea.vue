<template>
  <textarea
    v-model="model"
    :class="
      cn(
        'min-h-24 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-normal ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden',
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
