<template>
  <div class="flex flex-wrap items-center justify-end gap-2">
    <slot />
    <UIButton variant="outline" @click="$emit('cancel')">
      {{ $t("common.cancel") }}
    </UIButton>
    <UIButton type="submit" :form :disabled="pending">
      {{ action ?? $t("common.save") }}
    </UIButton>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  pending: boolean;
  action?: string;
  /** The ID of the form, if this is not inside of it */
  form?: string;
}>();
defineEmits<{ cancel: [] }>();
</script>
