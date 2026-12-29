<template>
  <nav
    v-if="page > 0 || hasNext"
    class="flex items-center justify-center gap-3"
    :aria-label="$t('page.header')"
  >
    <UIButton
      icon="chevron-left"
      size="icon"
      variant="outline"
      class="rtl:[&_svg]:rotate-180"
      :aria-label="$t('page.previous')"
      :disabled="pending || page === 0"
      @click="$emit('open', page - 1)"
    />
    <span class="text-sm tabular-nums" aria-live="polite">
      {{ $t("page.current", { n: page + 1, count }) }}
    </span>
    <UIButton
      icon="chevron-right"
      size="icon"
      variant="outline"
      class="rtl:[&_svg]:rotate-180"
      :aria-label="$t('page.next')"
      :disabled="pending || !hasNext"
      @click="$emit('open', page + 1)"
    />
  </nav>
</template>

<script setup lang="ts">
defineProps<{ page: number; count: number; hasNext: boolean; pending: boolean }>();
defineEmits<{ open: [page: number] }>();
</script>
