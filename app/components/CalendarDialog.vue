<template>
  <UIDialog v-model:open="isOpen" :title="$t('calendar.app')">
    <template #trigger><slot /></template>
    <p class="text-sm">{{ $t(address ? "apiKey.once" : "calendar.appText") }}</p>
    <template v-if="address">
      <code class="rounded-md border bg-muted p-3 text-xs wrap-anywhere select-all">{{
        address
      }}</code>
      <p class="text-sm text-muted-foreground">{{ $t("calendar.secret") }}</p>
    </template>
    <p v-else-if="exists" class="text-sm text-muted-foreground">
      {{ $t("calendar.exists") }}
    </p>
    <FormError :text="create.error.value ?? remove.error.value" />
    <div class="flex flex-wrap justify-end gap-2">
      <UIButton
        v-if="exists"
        icon="trash-2"
        variant="ghost"
        class="me-auto"
        :disabled="remove.pending.value"
        @click="remove.submit"
      >
        {{ $t("common.remove") }}
      </UIButton>
      <UIButton v-if="address" icon="copy" @click="copy(address)">
        {{ $t("common.copy") }}
      </UIButton>
      <UIButton
        v-else
        icon="plus"
        :disabled="create.pending.value"
        @click="create.submit"
      >
        {{ $t(exists ? "calendar.replace" : "calendar.create") }}
      </UIButton>
    </div>
  </UIDialog>
</template>

<script setup lang="ts">
const auth = useAuth();
const copy = useCopy();
const { fail } = useNotice();
const { apiUrl } = useRuntimeConfig().public;

const isOpen = ref(false);
const exists = ref(false);
/** Has the key in it, the API never shows it again */
const address = ref<string>();

const create = useSubmit(async () => {
  const { createCalendar } = await auth.request(CreateCalendarMutation);

  address.value = new URL(createCalendar, apiUrl).toString();
  exists.value = true;
});

const remove = useSubmit(async () => {
  await auth.request(DeleteCalendarMutation);
  address.value = undefined;
  exists.value = false;
});

watch(isOpen, async (open) => {
  // It should not stay around in the page
  address.value = undefined;
  create.error.value = remove.error.value = undefined;

  if (open) {
    try {
      const { current } = await auth.request(HasCalendarQuery);

      exists.value = current.user.hasCalendar === true;
    } catch (error) {
      fail(error);
    }
  }
});
</script>
