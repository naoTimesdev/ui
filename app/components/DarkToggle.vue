<template>
  <button
    type="button"
    class="size-6 transition-opacity duration-150 hover:opacity-80"
    :aria-label="$t('common.theme')"
    @click="colorMode.preference = isDark ? 'light' : 'dark'"
  >
    <Icon
      :name="isDark ? 'i-radix-icons-sun' : 'i-radix-icons-moon'"
      class="block size-full"
    />
  </button>
</template>

<script setup lang="ts">
const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === "dark");
</script>
