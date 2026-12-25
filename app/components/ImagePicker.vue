<template>
  <div class="flex flex-col gap-1.5">
    <label
      class="relative block size-24 cursor-pointer overflow-hidden rounded-md border bg-muted focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:brightness-90"
      :class="$props.class"
    >
      <span class="sr-only">{{ label }}</span>
      <img v-if="shown" :src="shown" alt="" class="size-full object-cover" />
      <span
        class="absolute inset-x-0 bottom-0 flex justify-center bg-black/60 py-1 text-white"
      >
        <Icon name="i-lucide-image-up" class="size-4" />
      </span>
      <input
        type="file"
        class="sr-only"
        accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/jxl"
        @change="choose"
      />
    </label>
    <FormError :text="error" />
  </div>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";

const { current } = defineProps<{
  label: string;
  /** The address of the image that is used now */
  current?: string;
  class?: HTMLAttributes["class"];
}>();

// The server has the same limit
const MAX_SIZE = 2 * 1024 * 1024;

const file = defineModel<File>();
const { t } = useI18n();
const error = ref<string>();
const preview = useObjectUrl(file);
const shown = computed(() => preview.value ?? current);

function choose(event: Event) {
  const input = event.target as HTMLInputElement;
  const chosen = input.files?.[0];

  error.value = chosen && chosen.size > MAX_SIZE ? t("errors.110") : undefined;

  if (chosen && !error.value) {
    file.value = chosen;
  }

  // Otherwise the same file cannot be chosen again
  input.value = "";
}
</script>
