<template>
  <div role="status" :aria-label="$t('common.loading')" class="grid gap-4">
    <div
      v-for="n in count"
      :key="n"
      class="h-20 rounded-lg bg-muted motion-safe:animate-pulse"
      :class="block"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{ count: number; block?: string }>();
</script>
