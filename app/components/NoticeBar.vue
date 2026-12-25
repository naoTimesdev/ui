<template>
  <!-- Always there, so that screen readers notice a new text in it -->
  <div
    class="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6"
    aria-live="polite"
  >
    <div
      v-if="notice"
      class="pointer-events-auto flex max-w-lg items-center gap-3 rounded-lg border bg-popover px-4 py-3 text-sm shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2"
      :class="{ 'border-red-500 dark:border-red-400': notice.error }"
      @mouseenter="stop"
      @mouseleave="start()"
      @focusin="stop"
      @focusout="start()"
    >
      <Icon
        :name="notice.error ? 'i-lucide-triangle-alert' : 'i-lucide-circle-check'"
        class="size-5 shrink-0"
        :class="notice.error ? 'text-red-600 dark:text-red-400' : 'text-primary'"
      />
      <span>{{ notice.text }}</span>
      <button
        v-if="notice.undo"
        type="button"
        class="font-semibold underline underline-offset-4"
        @click="undo"
      >
        {{ $t("common.undo") }}
      </button>
      <button type="button" :aria-label="$t('common.close')" @click="notice = undefined">
        <Icon name="i-lucide-x" class="block size-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const { notice } = useNotice();
// Stays while someone is about to use it
const { start, stop } = useTimeoutFn(() => (notice.value = undefined), 5000, {
  immediate: false,
});

watch(notice, (value) => (value ? start() : stop()));

function undo() {
  const run = notice.value?.undo;
  notice.value = undefined;
  run?.();
}
</script>
