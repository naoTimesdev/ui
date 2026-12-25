<template>
  <AlertDialogRoot v-model:open="open">
    <AlertDialogTrigger as-child><slot /></AlertDialogTrigger>
    <AlertDialogPortal>
      <AlertDialogOverlay class="fixed inset-0 z-40 bg-black/60" />
      <AlertDialogContent
        class="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-popover p-6 text-popover-foreground shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95"
      >
        <form class="flex flex-col gap-4" @submit.prevent="submit">
          <AlertDialogTitle class="font-semibold wrap-anywhere">
            {{ title }}
          </AlertDialogTitle>
          <AlertDialogDescription class="text-sm">{{ text }}</AlertDialogDescription>
          <UIField
            v-if="typed"
            v-model="answer"
            :label="$t('common.typeToConfirm', { text: typed })"
            autocomplete="off"
            required
          />
          <slot name="fields" />
          <FormError :text="error" />
          <div class="flex justify-end gap-2">
            <AlertDialogCancel as-child>
              <UIButton variant="outline">{{ $t("common.cancel") }}</UIButton>
            </AlertDialogCancel>
            <UIButton
              type="submit"
              variant="destructive"
              :disabled="
                pending || (typed !== undefined && answer.trim() !== typed.trim())
              "
            >
              {{ action }}
            </UIButton>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>

<script setup lang="ts">
const { run } = defineProps<{
  title: string;
  text: string;
  action: string;
  /** Has to be typed first, for what cannot be undone */
  typed?: string;
  run: () => Promise<unknown>;
}>();

const open = ref(false);
const answer = ref("");

const { pending, error, submit } = useSubmit(async () => {
  await run();
  open.value = false;
});

watch(open, () => {
  answer.value = "";
  error.value = undefined;
});
</script>
