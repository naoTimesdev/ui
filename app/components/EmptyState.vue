<template>
  <div class="flex flex-col items-center gap-4 px-4 py-16 text-center text-sm">
    <span class="rounded-full bg-muted p-4 text-muted-foreground">
      <Icon :name="icon" class="block size-6" />
    </span>
    <p>{{ text }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ icon: string; text: string }>();
</script>
