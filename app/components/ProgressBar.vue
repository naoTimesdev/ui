<template>
  <!-- The same is always written next to it -->
  <div class="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
    <div
      class="h-full rounded-full bg-primary transition-[width]"
      :style="{ width: `${total ? (done / total) * 100 : 0}%` }"
    />
  </div>
</template>

<script setup lang="ts">
defineProps<{ done: number; total: number }>();
</script>
