<template>
  <section class="min-w-0 rounded-lg border bg-card text-card-foreground">
    <div
      v-if="title"
      class="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-5"
    >
      <h2 class="me-auto font-semibold">{{ title }}</h2>
      <slot name="actions" />
    </div>
    <div
      :class="[
        title && 'not-empty:border-t',
        flush ? 'divide-y' : 'flex flex-col gap-4 p-4 sm:p-5',
      ]"
    >
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title?: string;
  /** For rows, which bring their own space */
  flush?: boolean;
}>();
</script>
