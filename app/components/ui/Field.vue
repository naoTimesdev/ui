<template>
  <label class="flex flex-col gap-1.5 text-sm" :class="$attrs.class as string">
    <span class="font-medium">{{ label }}</span>
    <slot><UIInput v-model="model" v-bind="{ ...$attrs, class: undefined }" /></slot>
    <span v-if="hint" class="text-xs text-muted-foreground">{{ hint }}</span>
  </label>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false });
defineProps<{ label: string; hint?: string }>();

const model = defineModel<string>();
</script>
