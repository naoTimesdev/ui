<template>
  <button
    type="button"
    class="flex size-9 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
    :aria-label="$t('common.theme')"
    @click="colorMode.preference = isDark ? 'light' : 'dark'"
  >
    <Icon :name="isDark ? 'i-radix-icons-sun' : 'i-radix-icons-moon'" class="size-5" />
  </button>
</template>

<script setup lang="ts">
const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === "dark");
</script>
