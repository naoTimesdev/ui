<template>
  <p role="alert" class="text-sm text-red-600 empty:hidden dark:text-red-400">
    {{ text }}
  </p>
</template>

<script setup lang="ts">
defineProps<{ text?: string }>();
</script>
