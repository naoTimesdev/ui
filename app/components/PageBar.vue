<template>
  <div class="border-b px-4 py-2 text-sm sm:px-8">
    <div class="mx-auto flex max-w-screen-2xl items-center gap-x-4">
      <div class="flex min-w-0 grow flex-wrap items-center gap-x-4 gap-y-1 wrap-anywhere">
        <slot />
      </div>
      <button
        type="button"
        class="shrink-0"
        :aria-label="$t('common.close')"
        @click="$emit('close')"
      >
        <Icon name="i-lucide-x" class="block size-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineEmits<{ close: [] }>();
</script>
