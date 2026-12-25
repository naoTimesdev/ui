<template>
  <time :datetime="date">{{
    new Date(date).toLocaleDateString(locale, { dateStyle: "long" })
  }}</time>
</template>

<script setup lang="ts">
defineProps<{ date: string }>();

const { locale } = useI18n();
</script>
