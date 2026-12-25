<template>
  <UIAvatar class="size-9 font-medium" aria-hidden="true">
    <UIAvatarImage v-if="picture" :src="picture" alt="" />
    <UIAvatarFallback>{{ initials(name) }}</UIAvatarFallback>
  </UIAvatar>
</template>

<script setup lang="ts">
const { image } = defineProps<{ name: string; image?: { url: string } | null }>();

const picture = computed(() => avatarUrl(image));
</script>
