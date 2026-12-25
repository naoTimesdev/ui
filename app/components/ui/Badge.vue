<template>
  <span
    class="inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-medium"
    :class="
      accent ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'
    "
  >
    <slot />
  </span>
</template>

<script setup lang="ts">
defineProps<{ accent?: boolean }>();
</script>
