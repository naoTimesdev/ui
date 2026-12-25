<template>
  <a
    :href="url"
    target="_blank"
    rel="noopener noreferrer"
    class="underline underline-offset-4"
    >{{ $t("progress.releaseUrl") }}</a
  >
</template>

<script setup lang="ts">
defineProps<{ url: string }>();
</script>
